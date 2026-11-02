import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireStaffSession, unauthorized } from "@/lib/guards";
import { parseInviteToken } from "@/lib/invite";

/*
 * POST /api/admin/invites/check-in
 *
 * Request: { tokenOrUrl: string, count?: number }
 *   — count defaults to seatsClaimed (or seatsAllowed) on first check-in;
 *     subsequent scans can add remaining guests (partial party arrival).
 *
 * Response: { invite, alreadyCheckedIn, justCheckedIn }
 *
 * Frontend: /admin/check-in scanner. Only marks entry for attending=yes parties.
 */

const schema = z.object({
  tokenOrUrl: z.string().min(1),
  count: z.coerce.number().int().min(1).max(20).optional(),
});

export async function POST(req: NextRequest) {
  if (!(await requireStaffSession())) return unauthorized();

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "tokenOrUrl required." }, { status: 400 });
  }

  const token = parseInviteToken(parsed.data.tokenOrUrl);
  if (!token) {
    return NextResponse.json({ error: "Could not read invite token." }, { status: 400 });
  }

  const party = await db.inviteParty.findUnique({ where: { token } });
  if (!party) {
    return NextResponse.json({ error: "Invite not found." }, { status: 404 });
  }

  if (party.attending !== "yes") {
    return NextResponse.json(
      {
        error:
          party.attending === "no"
            ? "This invite declined — not a valid entry ticket."
            : "Guest has not RSVP'd yes yet — no ticket issued.",
        invite: party,
      },
      { status: 409 }
    );
  }

  const expected = party.seatsClaimed ?? party.seatsAllowed;
  const already = party.checkedInCount;
  if (already >= expected) {
    return NextResponse.json({
      alreadyCheckedIn: true,
      justCheckedIn: false,
      invite: party,
      message: `Already checked in (${already}/${expected}) at ${party.checkedInAt?.toISOString() ?? "—"}.`,
    });
  }

  const add = parsed.data.count ?? expected - already;
  const nextCount = Math.min(expected, already + Math.max(1, add));

  const updated = await db.inviteParty.update({
    where: { id: party.id },
    data: {
      checkedInCount: nextCount,
      checkedInAt: party.checkedInAt ?? new Date(),
    },
  });

  return NextResponse.json({
    alreadyCheckedIn: false,
    justCheckedIn: true,
    invite: updated,
    message: `Checked in ${nextCount}/${expected} — ${updated.displayName}${
      updated.tableNumber ? ` · Table ${updated.tableNumber}` : ""
    }`,
  });
}
