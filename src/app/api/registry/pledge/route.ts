import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

/*
 * POST /api/registry/pledge  (public)
 *
 * Creates a PENDING pledge. Does not charge yet — call payment/initiate
 * next for Monime, or submit a manualNote for the manual path.
 *
 * Request: {
 *   itemId, guestName, guestEmail, guestPhone?, slots,
 *   currency: "SLL" | "USD", notes?, paymentMethod: "monime" | "manual",
 *   manualNote?
 * }
 * Response: { pledge: { id, amountSLL, amountUSD, slots, status, … } }
 *
 * Frontend: PledgeModal step 2/3.
 */

const schema = z.object({
  itemId: z.string().min(1),
  guestName: z.string().min(1).max(100),
  guestEmail: z.string().email(),
  guestPhone: z.string().max(25).optional(),
  slots: z.coerce.number().int().min(1).max(50),
  currency: z.enum(["SLL", "USD"]).default("SLL"),
  notes: z.string().max(500).optional(),
  paymentMethod: z.enum(["monime", "manual"]),
  manualNote: z.string().max(200).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid pledge data." }, { status: 400 });
    }

    const data = parsed.data;

    // Monime Checkout currently supports SLE only — leone path required for monime
    if (data.paymentMethod === "monime" && data.currency !== "SLL") {
      return NextResponse.json(
        { error: "Mobile money (Monime) is available in Leone only. Use manual transfer for USD." },
        { status: 400 }
      );
    }

    const item = await db.registryItem.findFirst({
      where: { id: data.itemId, isActive: true },
      include: {
        pledges: {
          where: { status: { in: ["PAID", "PENDING"] } },
          select: { slots: true },
        },
      },
    });

    if (!item) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }

    const slotsFilled = item.pledges.reduce((s, p) => s + p.slots, 0);
    const remaining = item.divisions - slotsFilled;
    if (data.slots > remaining) {
      return NextResponse.json(
        { error: `Only ${remaining} share${remaining === 1 ? "" : "s"} left on this item.` },
        { status: 409 }
      );
    }

    const amountSLL = data.slots * item.pricePerSlotSLL;
    const amountUSD = data.slots * item.pricePerSlotUSD;

    const pledge = await db.pledge.create({
      data: {
        item: { connect: { id: item.id } },
        guestName: data.guestName.trim(),
        guestEmail: data.guestEmail.trim().toLowerCase(),
        guestPhone: data.guestPhone?.trim() || null,
        slots: data.slots,
        amountSLL,
        amountUSD,
        currency: data.currency,
        status: "PENDING",
        paymentMethod: data.paymentMethod,
        manualNote: data.manualNote?.trim() || null,
        notes: data.notes?.trim() || null,
      },
    });

    await db.adminNotification.create({
      data: {
        type: "pledge",
        title: `New pledge — ${data.guestName} · ${item.name} (${data.slots} share${data.slots > 1 ? "s" : ""}, ${data.paymentMethod})`,
        body: data.notes ?? null,
        relatedId: pledge.id,
      },
    });

    return NextResponse.json({
      pledge: {
        id: pledge.id,
        itemId: item.id,
        itemName: item.name,
        slots: pledge.slots,
        amountSLL: pledge.amountSLL,
        amountUSD: pledge.amountUSD,
        currency: pledge.currency,
        status: pledge.status,
        paymentMethod: pledge.paymentMethod,
      },
    });
  } catch (error) {
    console.error("[registry/pledge]", error);
    return NextResponse.json({ error: "Could not create pledge." }, { status: 500 });
  }
}
