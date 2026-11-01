import { NextResponse } from "next/server";

/*
 * POST /api/rsvp — retired.
 *
 * Open homepage RSVP is removed. Guests reply via /invite/[token]
 * (InviteParty). Legacy `Rsvp` rows may still exist in Mongo; admin
 * no longer surfaces them — use /admin/invites.
 */

export async function POST() {
  return NextResponse.json(
    {
      error:
        "Open RSVP is closed. Please use the private invite link we sent you.",
    },
    { status: 410 }
  );
}
