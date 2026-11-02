import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { parseMonimeWebhookPayload, verifyMonimeWebhook } from "@/lib/payment";
import { sendPledgePaidEmails } from "@/lib/registryEmail";

/*
 * POST /api/registry/payment/webhook
 *
 * Monime webhook receiver (Caph envelope: event.name + object + data).
 * Configure in Monime dashboard:
 *   URL:    https://www.shekish.com/api/registry/payment/webhook
 *           (use www — apex shekish.com 308-redirects; Monime treats that as failure)
 *   Events: checkout_session.completed | expired | cancelled
 *   Secret: MONIME_WEBHOOK_SECRET (same HS256 secret; header t=…,v1=base64)
 *
 * Contract (unchanged for Monime; additive fields only):
 *   Response: { received: true, matched: boolean, pledgeId?, event?, action? }
 *             | 401 { error } | 500 { error }
 *
 * Marks PAID only on checkout_session.completed — never on pledge create.
 * Return-URL verify (GET /api/registry/payment/verify) remains the UX backup.
 */

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("monime-signature") ?? req.headers.get("Monime-Signature");

  const secretConfigured =
    !!process.env.MONIME_WEBHOOK_SECRET &&
    !process.env.MONIME_WEBHOOK_SECRET.startsWith("your_");

  if (secretConfigured) {
    if (!verifyMonimeWebhook(rawBody, signature)) {
      return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
    }
  } else {
    console.warn("[monime webhook] MONIME_WEBHOOK_SECRET unset — skipping signature check");
  }

  try {
    const payload = JSON.parse(rawBody) as Record<string, unknown>;
    const parsed = parseMonimeWebhookPayload(payload);

    if (parsed.outcome === "ignored") {
      return NextResponse.json({
        received: true,
        matched: false,
        event: parsed.eventName || null,
        action: "ignored",
      });
    }

    const pledge =
      (parsed.pledgeId
        ? await db.pledge.findUnique({ where: { id: parsed.pledgeId } })
        : null) ??
      (parsed.sessionId
        ? await db.pledge.findFirst({ where: { paymentRef: parsed.sessionId } })
        : null);

    if (!pledge) {
      console.warn("[monime webhook] No matching pledge", {
        event: parsed.eventName,
        sessionId: parsed.sessionId,
        pledgeId: parsed.pledgeId,
      });
      return NextResponse.json({
        received: true,
        matched: false,
        event: parsed.eventName,
        action: parsed.outcome,
      });
    }

    if (parsed.outcome === "paid") {
      if (pledge.status !== "PAID") {
        await db.pledge.update({
          where: { id: pledge.id },
          data: {
            status: "PAID",
            paymentRef: parsed.sessionId || pledge.paymentRef,
          },
        });
        await db.adminNotification.create({
          data: {
            type: "pledge",
            title: `Payment confirmed (webhook) — ${pledge.guestName}`,
            body: parsed.eventName || "checkout_session.completed",
            relatedId: pledge.id,
          },
        });
        // Guest thank-you + couple alert (idempotent; never fails the webhook)
        await sendPledgePaidEmails(pledge.id);
      }
      return NextResponse.json({
        received: true,
        matched: true,
        pledgeId: pledge.id,
        event: parsed.eventName,
        action: "paid",
      });
    }

    // cancelled / expired
    if (pledge.status === "PENDING") {
      await db.pledge.update({
        where: { id: pledge.id },
        data: { status: "CANCELLED" },
      });
    }

    return NextResponse.json({
      received: true,
      matched: true,
      pledgeId: pledge.id,
      event: parsed.eventName,
      action: "cancelled",
    });
  } catch (error) {
    console.error("[monime webhook]", error);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
