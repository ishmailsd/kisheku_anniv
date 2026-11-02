import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireFullAdmin, unauthorized } from "@/lib/guards";
import { invitePublicUrl, whatsappInviteUrl } from "@/lib/invite";
import { normalizePhone } from "@/lib/utils";

/*
 * PATCH  /api/admin/invites/[id] — update seating / contact / seats
 * DELETE /api/admin/invites/[id]
 *
 * Frontend: /admin/invites list + seating chart.
 */

const patchSchema = z.object({
  displayName: z.string().min(1).max(120).optional(),
  seatsAllowed: z.coerce.number().int().min(1).max(20).optional(),
  phone: z.string().max(25).optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal("")),
  tableNumber: z.string().max(40).optional().nullable(),
  tableNotes: z.string().max(200).optional().nullable(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: Ctx) {
  if (!(await requireFullAdmin())) return unauthorized();
  const { id } = await ctx.params;

  const parsed = patchSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid data." }, { status: 400 });
  }

  const existing = await db.inviteParty.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Invite not found." }, { status: 404 });
  }

  const d = parsed.data;
  let phone = existing.phone;
  if (d.phone !== undefined) {
    const raw = d.phone?.trim() || "";
    phone = raw ? normalizePhone(raw) || raw : null;
  }

  let email = existing.email;
  if (d.email !== undefined) {
    email = d.email?.trim().toLowerCase() || null;
  }

  const nextSeatsAllowed = d.seatsAllowed ?? existing.seatsAllowed;
  // Keep claimed seats coherent if admin shrinks the party size
  let seatsClaimed: number | null | undefined = undefined;
  if (
    d.seatsAllowed !== undefined &&
    existing.seatsClaimed != null &&
    existing.seatsClaimed > nextSeatsAllowed
  ) {
    seatsClaimed = nextSeatsAllowed;
  }

  const party = await db.inviteParty.update({
    where: { id },
    data: {
      displayName: d.displayName?.trim() ?? undefined,
      seatsAllowed: d.seatsAllowed ?? undefined,
      ...(seatsClaimed !== undefined ? { seatsClaimed } : {}),
      phone,
      email,
      tableNumber:
        d.tableNumber === undefined ? undefined : d.tableNumber?.trim() || null,
      tableNotes:
        d.tableNotes === undefined ? undefined : d.tableNotes?.trim() || null,
    },
  });

  return NextResponse.json({
    invite: {
      ...party,
      inviteUrl: invitePublicUrl(party.token),
      whatsappUrl: party.phone
        ? whatsappInviteUrl(party.phone, party.token, party.displayName)
        : null,
    },
  });
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  if (!(await requireFullAdmin())) return unauthorized();
  const { id } = await ctx.params;

  try {
    await db.inviteParty.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Invite not found." }, { status: 404 });
  }
}
