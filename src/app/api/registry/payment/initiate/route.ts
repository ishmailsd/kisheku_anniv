import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { initiateMonimePayment } from "@/lib/payment";

/*
 * POST /api/registry/payment/initiate  (public)
 *
 * Request:  { pledgeId: string }
 * Response: { paymentUrl: string, sessionId: string }
 *
 * Creates a Monime Checkout Session, stores session id on the pledge
 * (paymentRef), returns redirectUrl for the browser.
 */

const schema = z.object({ pledgeId: z.string().min(1) });

export async function POST(req: NextRequest) {
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "pledgeId required." }, { status: 400 });
    }

    const pledge = await db.pledge.findUnique({
      where: { id: parsed.data.pledgeId },
      include: { item: true },
    });

    if (!pledge || pledge.status !== "PENDING") {
      return NextResponse.json({ error: "Pledge not found or already settled." }, { status: 404 });
    }

    if (pledge.paymentMethod !== "monime") {
      return NextResponse.json({ error: "This pledge is not a Monime payment." }, { status: 400 });
    }

    const sharePriceLeone =
      pledge.slots > 0 ? pledge.amountSLL / pledge.slots : pledge.item.pricePerSlotSLL;

    const session = await initiateMonimePayment({
      pledgeId: pledge.id,
      amountLeone: pledge.amountSLL,
      slots: pledge.slots,
      sharePriceLeone,
      customerName: pledge.guestName,
      customerEmail: pledge.guestEmail,
      itemName: pledge.item.name,
    });

    await db.pledge.update({
      where: { id: pledge.id },
      data: { paymentRef: session.sessionId },
    });

    return NextResponse.json({
      paymentUrl: session.paymentUrl,
      sessionId: session.sessionId,
    });
  } catch (error) {
    console.error("[registry/payment/initiate]", error);
    const message = error instanceof Error ? error.message : "Payment initiation failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
