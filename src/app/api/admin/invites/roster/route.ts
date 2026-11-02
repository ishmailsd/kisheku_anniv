import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireStaffSession, unauthorized } from "@/lib/guards";

/*
 * GET /api/admin/invites/roster
 *
 * Read-only door list for admin + usher (no compose/delete fields beyond what’s
 * needed at the door). Prefer this over GET /api/admin/invites for check-in.
 *
 * Response: { invites: DoorInvite[] }
 * Frontend: /admin/check-in roster + filters.
 */

export async function GET() {
  if (!(await requireStaffSession())) return unauthorized();

  const parties = await db.inviteParty.findMany({
    orderBy: [{ tableNumber: "asc" }, { displayName: "asc" }],
  });

  return NextResponse.json({
    invites: parties.map((p) => ({
      id: p.id,
      token: p.token,
      displayName: p.displayName,
      attending: p.attending,
      seatsAllowed: p.seatsAllowed,
      seatsClaimed: p.seatsClaimed,
      guestNames: p.guestNames,
      tableNumber: p.tableNumber,
      tableNotes: p.tableNotes,
      checkedInAt: p.checkedInAt,
      checkedInCount: p.checkedInCount,
    })),
  });
}
