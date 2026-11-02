import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireFullAdmin, unauthorized } from "@/lib/guards";
import {
  generateInviteToken,
  invitePublicUrl,
  whatsappInviteUrl,
} from "@/lib/invite";
import { normalizePhone } from "@/lib/utils";

/*
 * GET  /api/admin/invites
 *   Query: ?table=3 (optional filter)
 *   Response: { invites: [...] } newest first
 *
 * POST /api/admin/invites  — compose at send time
 *   Request: { displayName, seatsAllowed, phone?, email?, tableNumber?, tableNotes? }
 *   Response: { invite, inviteUrl, whatsappUrl }
 *
 * Frontend: /admin/invites Compose form → Open WhatsApp.
 */

const createSchema = z.object({
  displayName: z.string().min(1).max(120),
  seatsAllowed: z.coerce.number().int().min(1).max(20),
  phone: z.string().max(25).optional().or(z.literal("")),
  email: z.string().email().optional().or(z.literal("")),
  tableNumber: z.string().max(40).optional().or(z.literal("")),
  tableNotes: z.string().max(200).optional().or(z.literal("")),
});

function shapeAdmin(party: {
  id: string;
  token: string;
  displayName: string;
  phone: string | null;
  email: string | null;
  seatsAllowed: number;
  attending: string | null;
  seatsClaimed: number | null;
  guestNames: string[];
  mealPref: string | null;
  dietary: string | null;
  message: string | null;
  tableNumber: string | null;
  tableNotes: string | null;
  checkedInAt: Date | null;
  checkedInCount: number;
  createdAt: Date;
  updatedAt: Date;
}) {
  const inviteUrl = invitePublicUrl(party.token);
  return {
    ...party,
    inviteUrl,
    whatsappUrl: party.phone ? whatsappInviteUrl(party.phone, party.token, party.displayName) : null,
  };
}

export async function GET(req: NextRequest) {
  if (!(await requireFullAdmin())) return unauthorized();

  const table = req.nextUrl.searchParams.get("table")?.trim() || undefined;

  const invites = await db.inviteParty.findMany({
    where: table ? { tableNumber: table } : undefined,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ invites: invites.map(shapeAdmin) });
}

export async function POST(req: NextRequest) {
  if (!(await requireFullAdmin())) return unauthorized();

  const parsed = createSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid invite data." }, { status: 400 });
  }

  const d = parsed.data;
  const phoneRaw = d.phone?.trim() || "";
  const phone = phoneRaw ? normalizePhone(phoneRaw) || phoneRaw : null;
  const email = d.email?.trim().toLowerCase() || null;

  let token = generateInviteToken();
  for (let i = 0; i < 5; i++) {
    const clash = await db.inviteParty.findUnique({ where: { token } });
    if (!clash) break;
    token = generateInviteToken();
  }

  const party = await db.inviteParty.create({
    data: {
      token,
      displayName: d.displayName.trim(),
      seatsAllowed: d.seatsAllowed,
      phone,
      email,
      tableNumber: d.tableNumber?.trim() || null,
      tableNotes: d.tableNotes?.trim() || null,
    },
  });

  const inviteUrl = invitePublicUrl(party.token);
  const whatsappUrl = phone ? whatsappInviteUrl(phone, party.token, party.displayName) : null;

  return NextResponse.json({
    invite: shapeAdmin(party),
    inviteUrl,
    whatsappUrl,
  });
}
