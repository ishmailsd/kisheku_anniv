import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { publicInviteShape } from "@/lib/invite";

/*
 * GET  /api/invite/[token]  — public ticket + RSVP state
 * PATCH /api/invite/[token] — guest RSVP (yes/no + seats/meals)
 *
 * Frontend: /invite/[token]
 *   - Declining clears ticket (attending=no, no check-in)
 *   - Accepting issues ticket (same URL / QR)
 * Guests may update until you stop sharing links; no server-side deadline block.
 */

type Ctx = { params: Promise<{ token: string }> };

const rsvpSchema = z.object({
  attending: z.enum(["yes", "no"]),
  seatsClaimed: z.coerce.number().int().min(1).max(20).optional(),
  guestNames: z.array(z.string().max(80)).max(20).optional(),
  mealPref: z
    .enum(["chicken", "fish", "vegetarian", "vegan", "no_preference"])
    .optional(),
  dietary: z.string().max(200).optional(),
  message: z.string().max(500).optional(),
});

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { token } = await ctx.params;
  const party = await db.inviteParty.findUnique({ where: { token } });
  if (!party) {
    return NextResponse.json({ error: "Invite not found." }, { status: 404 });
  }
  return NextResponse.json({ invite: publicInviteShape(party) });
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const { token } = await ctx.params;
  const party = await db.inviteParty.findUnique({ where: { token } });
  if (!party) {
    return NextResponse.json({ error: "Invite not found." }, { status: 404 });
  }

  const parsed = rsvpSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid RSVP data." }, { status: 400 });
  }

  const data = parsed.data;
  const isYes = data.attending === "yes";

  let seatsClaimed: number | null = null;
  if (isYes) {
    seatsClaimed = Math.min(
      party.seatsAllowed,
      data.seatsClaimed ?? party.seatsAllowed
    );
  }

  const updated = await db.inviteParty.update({
    where: { id: party.id },
    data: {
      attending: data.attending,
      seatsClaimed,
      guestNames: isYes ? (data.guestNames ?? []).map((n) => n.trim()).filter(Boolean) : [],
      mealPref: isYes ? data.mealPref ?? null : null,
      dietary: isYes ? data.dietary?.trim() || null : null,
      message: data.message?.trim() || null,
      // Changing RSVP after partial check-in: keep check-in counts (door of record)
    },
  });

  const fullName = updated.displayName;
  await db.adminNotification.create({
    data: {
      type: "rsvp",
      title: isYes
        ? `Invite RSVP — ${fullName} (attending, ${seatsClaimed} guest${(seatsClaimed ?? 1) > 1 ? "s" : ""})`
        : `Invite decline — ${fullName}`,
      body: data.message ?? null,
      relatedId: updated.id,
    },
  });

  return NextResponse.json({ invite: publicInviteShape(updated) });
}
