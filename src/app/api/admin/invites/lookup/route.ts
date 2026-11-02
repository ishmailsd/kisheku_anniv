import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireStaffSession, unauthorized } from "@/lib/guards";
import { parseInviteToken } from "@/lib/invite";

/*
 * GET /api/admin/invites/lookup?q=<token or invite URL>
 * Preview before check-in (door tablet).
 */

export async function GET(req: NextRequest) {
  if (!(await requireStaffSession())) return unauthorized();

  const q = req.nextUrl.searchParams.get("q") ?? "";
  const token = parseInviteToken(q);
  if (!token) {
    return NextResponse.json({ error: "Could not read invite token." }, { status: 400 });
  }

  const party = await db.inviteParty.findUnique({ where: { token } });
  if (!party) {
    return NextResponse.json({ error: "Invite not found." }, { status: 404 });
  }

  return NextResponse.json({ invite: party });
}
