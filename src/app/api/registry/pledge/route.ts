import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { resolveSharePriceLeones, SHARE_PRICE_LEONES } from "@/lib/registryCanonical";

/*
 * POST /api/registry/pledge  (public)
 *
 * Creates a PENDING pledge, then the client calls payment/initiate for Monime.
 * Soft goal: pledges are always allowed even after the item target is met.
 * Share price is Le 100 (resolveSharePriceLeones) — never bill the full goal as one share.
 *
 * Request: {
 *   itemId, guestName,
 *   guestEmail?, guestPhone?,   // at least one required
 *   slots, notes?
 * }
 * Response: { pledge: { id, amountSLL, amountUSD, slots, sharePriceSLL, status, … } }
 *           | 400 { error }
 *
 * Frontend: PledgeModal — name required; email or phone (or both).
 */

const MAX_SHARES_PER_PLEDGE = 300;

const schema = z
  .object({
    itemId: z.string().min(1),
    guestName: z.string().min(1).max(100),
    guestEmail: z.union([z.string().email(), z.literal("")]).optional(),
    guestPhone: z.string().max(25).optional(),
    slots: z.coerce.number().int().min(1).max(MAX_SHARES_PER_PLEDGE),
    notes: z.string().max(500).optional(),
  })
  .superRefine((data, ctx) => {
    const email = data.guestEmail?.trim() ?? "";
    const phone = data.guestPhone?.trim() ?? "";
    if (!email && !phone) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide an email or phone number so we can reach you.",
        path: ["guestEmail"],
      });
    }
  });

export async function POST(req: NextRequest) {
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      const msg =
        parsed.error.issues.find((i) => i.message.includes("email or phone"))?.message ??
        "Invalid pledge data.";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const data = parsed.data;
    const guestEmail = data.guestEmail?.trim().toLowerCase() || null;
    const guestPhone = data.guestPhone?.trim() || null;

    const item = await db.registryItem.findFirst({
      where: { id: data.itemId, isActive: true },
    });

    if (!item) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }

    const sharePriceSLL = resolveSharePriceLeones(item);
    const amountSLL = data.slots * sharePriceSLL;
    const amountUSD = 0;

    if (sharePriceSLL !== item.pricePerSlotSLL || item.pricePerSlotSLL === item.totalPriceSLL) {
      console.warn("[registry/pledge] Corrected stale share price", {
        itemId: item.id,
        name: item.name,
        dbPricePerSlot: item.pricePerSlotSLL,
        divisions: item.divisions,
        using: sharePriceSLL,
      });
    }

    const pledge = await db.pledge.create({
      data: {
        item: { connect: { id: item.id } },
        guestName: data.guestName.trim(),
        guestEmail,
        guestPhone,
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
        title: `New pledge — ${data.guestName} · ${item.name} (${data.slots}×Le ${sharePriceSLL}, monime)`,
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
        sharePriceSLL,
        amountSLL: pledge.amountSLL,
        amountUSD: pledge.amountUSD,
        currency: pledge.currency,
        status: pledge.status,
        paymentMethod: pledge.paymentMethod,
        guestEmail: pledge.guestEmail,
        guestPhone: pledge.guestPhone,
        canonicalSharePrice: SHARE_PRICE_LEONES,
      },
    });
  } catch (error) {
    console.error("[registry/pledge]", error);
    return NextResponse.json({ error: "Could not create pledge." }, { status: 500 });
  }
}
