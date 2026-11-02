import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireStaffSession, unauthorized } from "@/lib/guards";
import { parseInviteToken } from "@/lib/invite";

/*
 * GET /api/admin/invites/lookup?q=<token | invite URL | guest name>
 *
 * 1) Token/URL → single party
 * 2) Name fallback (door / iPhone): match displayName + guestNames
 *    → { invite } if one hit, else { matches: [...] }
 *
 * Frontend: /admin/check-in
 */

function publicDoorInvite(party: {
  id: string;
  token: string;
  displayName: string;
  attending: string | null;
  seatsAllowed: number;
  seatsClaimed: number | null;
  guestNames: string[];
  tableNumber: string | null;
  tableNotes: string | null;
  checkedInAt: Date | null;
  checkedInCount: number;
}) {
  return {
    id: party.id,
    token: party.token,
    displayName: party.displayName,
    attending: party.attending,
    seatsAllowed: party.seatsAllowed,
    seatsClaimed: party.seatsClaimed,
    guestNames: party.guestNames,
    tableNumber: party.tableNumber,
    tableNotes: party.tableNotes,
    checkedInAt: party.checkedInAt,
    checkedInCount: party.checkedInCount,
  };
}

export async function GET(req: NextRequest) {
  if (!(await requireStaffSession())) return unauthorized();

  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  if (!q) {
    return NextResponse.json(
      { error: "Enter a ticket link, token, or guest name." },
      { status: 400 }
    );
  }

  const token = parseInviteToken(q);
  if (token) {
    const party = await db.inviteParty.findUnique({ where: { token } });
    if (!party) {
      return NextResponse.json({ error: "Invite not found." }, { status: 404 });
    }
    return NextResponse.json({ invite: publicDoorInvite(party), matches: [] });
  }

  if (q.length < 2) {
    return NextResponse.json(
      { error: "Type at least 2 letters of the guest name." },
      { status: 400 }
    );
  }

  // Wedding-scale list: filter in memory (Mongo Prisma string mode varies by version).
  const all = await db.inviteParty.findMany({
    orderBy: { displayName: "asc" },
    take: 500,
  });
  const needle = q.toLowerCase();
  const matches = all
    .filter((p) => {
      if (p.displayName.toLowerCase().includes(needle)) return true;
      return p.guestNames.some((n) => n.toLowerCase().includes(needle));
    })
    .sort((a, b) => {
      const rank = (x: string | null) => (x === "yes" ? 0 : x === "no" ? 2 : 1);
      const d = rank(a.attending) - rank(b.attending);
      if (d !== 0) return d;
      return a.displayName.localeCompare(b.displayName);
    })
    .slice(0, 20);

  if (matches.length === 0) {
    return NextResponse.json(
      {
        error:
          "No guest matched that name. Try another spelling or the ticket link.",
      },
      { status: 404 }
    );
  }

  if (matches.length === 1) {
    return NextResponse.json({
      invite: publicDoorInvite(matches[0]!),
      matches: [],
    });
  }

  return NextResponse.json({
    invite: null,
    matches: matches.map(publicDoorInvite),
  });
}
