import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

/*
 * POST /api/registry/pledge  (public)
 *
 * Creates a PENDING pledge, then the client calls payment/initiate for Monime.
 * Soft goal: pledges are always allowed even after the item target is met.
 * Payment is Monime only (guest picks Orange / Afrimoney on Monime's page).
 *
 * Request: {
 *   itemId, guestName, guestEmail, guestPhone?, slots, notes?
 * }
 * Response: { pledge: { id, amountSLL, amountUSD, slots, status, … } }
 *
 * Frontend: PledgeModal.
 */

/** Enough for a full getaway goal (240 × Le 100) in one gift if desired. */
const MAX_SHARES_PER_PLEDGE = 300;

const schema = z.object({
  itemId: z.string().min(1),
  guestName: z.string().min(1).max(100),
  guestEmail: z.string().email(),
  guestPhone: z.string().max(25).optional(),
  slots: z.coerce.number().int().min(1).max(MAX_SHARES_PER_PLEDGE),
  notes: z.string().max(500).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid pledge data." }, { status: 400 });
    }

    const data = parsed.data;

    const item = await db.registryItem.findFirst({
      where: { id: data.itemId, isActive: true },
    });

    if (!item) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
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
        currency: "SLL",
        status: "PENDING",
        paymentMethod: "monime",
        notes: data.notes?.trim() || null,
      },
    });

    await db.adminNotification.create({
      data: {
        type: "pledge",
        title: `New pledge — ${data.guestName} · ${item.name} (${data.slots} share${data.slots > 1 ? "s" : ""}, monime)`,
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
