import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyMonimePayment } from "@/lib/payment";
import { sendPledgePaidEmails } from "@/lib/registryEmail";

/*
 * GET /api/registry/payment/verify?txRef={pledgeId}  (public)
 *
 * Looks up the pledge, asks Monime for checkout-session status, marks PAID
 * if completed. Used when the guest returns from Monime (successUrl).
 *
 * Response: { status: "successful" | "pending" | "failed" | "not_found", pledgeId? }
 */

export async function GET(req: NextRequest) {
  try {
    const txRef = req.nextUrl.searchParams.get("txRef");
    if (!txRef) {
      return NextResponse.json({ error: "txRef required." }, { status: 400 });
    }

    const pledge = await db.pledge.findUnique({ where: { id: txRef } });
    if (!pledge) {
      return NextResponse.json({ status: "not_found" });
    }

    if (pledge.status === "PAID") {
      return NextResponse.json({ status: "successful", pledgeId: pledge.id });
    }

    if (pledge.status === "CANCELLED") {
      return NextResponse.json({ status: "failed", pledgeId: pledge.id });
    }

    if (!pledge.paymentRef) {
      return NextResponse.json({ status: "pending", pledgeId: pledge.id });
    }

    const monimeStatus = await verifyMonimePayment(pledge.paymentRef);

    if (monimeStatus === "successful") {
      await db.pledge.update({
        where: { id: pledge.id },
        data: { status: "PAID" },
      });
      await db.adminNotification.create({
        data: {
          type: "pledge",
          title: `Payment confirmed — ${pledge.guestName}`,
          body: `Monime session ${pledge.paymentRef}`,
          relatedId: pledge.id,
        },
      });
      await sendPledgePaidEmails(pledge.id);
      return NextResponse.json({ status: "successful", pledgeId: pledge.id });
    }

    if (monimeStatus === "failed") {
      return NextResponse.json({ status: "failed", pledgeId: pledge.id });
    }

    return NextResponse.json({ status: "pending", pledgeId: pledge.id });
  } catch (error) {
    console.error("[registry/payment/verify]", error);
    return NextResponse.json({ error: "Verification failed." }, { status: 500 });
  }
}
