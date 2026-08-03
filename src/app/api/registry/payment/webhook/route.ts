import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyMonimeWebhook } from "@/lib/payment";

/*
 * POST /api/registry/payment/webhook
 *
 * Monime webhook receiver. Verify Monime-Signature when
 * MONIME_WEBHOOK_SECRET is set; if secret is unset (local/dev), accept
 * payloads but log a warning — set the secret before production.
 *
 * Expected events (configure in Monime dashboard):
 *   checkout_session.completed | expired | cancelled
 *
 * Body shapes vary; we look for session id / reference / pledgeId in
 * result, data, or metadata and mark the matching pledge PAID.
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
    const eventType = String(
      payload.type ?? payload.event ?? payload.eventType ?? ""
    ).toLowerCase();

    const result =
      (payload.result as Record<string, unknown> | undefined) ??
      (payload.data as Record<string, unknown> | undefined) ??
      payload;

    const sessionId = String(result.id ?? result.sessionId ?? "");
    const reference = String(result.reference ?? result.callbackState ?? "");
    const metadata = (result.metadata ?? {}) as Record<string, string>;
    const pledgeIdFromMeta = metadata.pledgeId ?? "";

    const isSuccess =
      eventType.includes("completed") ||
      eventType.includes("successful") ||
      String(result.status ?? "").toLowerCase() === "completed";

    const isFailure =
      eventType.includes("expired") ||
      eventType.includes("cancelled") ||
      eventType.includes("canceled") ||
      eventType.includes("failed");

    let pledge =
      (pledgeIdFromMeta
        ? await db.pledge.findUnique({ where: { id: pledgeIdFromMeta } })
        : null) ??
      (reference ? await db.pledge.findUnique({ where: { id: reference } }) : null) ??
      (sessionId
        ? await db.pledge.findFirst({ where: { paymentRef: sessionId } })
        : null);

    if (!pledge) {
      console.warn("[monime webhook] No matching pledge", { eventType, sessionId, reference });
      return NextResponse.json({ received: true, matched: false });
    }

    if (isSuccess && pledge.status !== "PAID") {
      await db.pledge.update({
        where: { id: pledge.id },
        data: {
          status: "PAID",
          paymentRef: sessionId || pledge.paymentRef,
        },
      });
      await db.adminNotification.create({
        data: {
          type: "pledge",
          title: `Payment confirmed (webhook) — ${pledge.guestName}`,
          body: eventType || "checkout_session.completed",
          relatedId: pledge.id,
        },
      });
    } else if (isFailure && pledge.status === "PENDING") {
      await db.pledge.update({
        where: { id: pledge.id },
        data: { status: "CANCELLED" },
      });
    }

    return NextResponse.json({ received: true, matched: true, pledgeId: pledge.id });
  } catch (error) {
    console.error("[monime webhook]", error);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
