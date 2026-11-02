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
 *   Request: { displayName, seatsAllowed, phone?, email?, tableNumber?, tableNotes?, forceDuplicate? }
 *   Response: { invite, inviteUrl, whatsappUrl }
 *           | 409 { error, code: "DUPLICATE_CONTACT", matches: [...] }  (unless forceDuplicate)
 *
 * Frontend: Compose → on 409 show Resend / Edit / Create anyway.
 */

const createSchema = z.object({
  displayName: z.string().min(1).max(120),
  seatsAllowed: z.coerce.number().int().min(1).max(20),
  phone: z.string().max(25).optional().or(z.literal("")),
  email: z.string().email().optional().or(z.literal("")),
  tableNumber: z.string().max(40).optional().or(z.literal("")),
  tableNotes: z.string().max(200).optional().or(z.literal("")),
  /** Soft duplicate: without this, matching phone/email returns 409 */
  forceDuplicate: z.boolean().optional(),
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

  if (!d.forceDuplicate && (phone || email)) {
    const or: { phone?: string; email?: string }[] = [];
    if (phone) {
      or.push({ phone });
      // Also catch an un-normalized twin if someone typed the same digits differently
      if (phoneRaw && phoneRaw !== phone) or.push({ phone: phoneRaw });
    }
    if (email) or.push({ email });

    const matches = await db.inviteParty.findMany({
      where: { OR: or },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    if (matches.length > 0) {
      return NextResponse.json(
        {
          error: "An invite already exists for this phone or email.",
          code: "DUPLICATE_CONTACT",
          matches: matches.map(shapeAdmin),
        },
        { status: 409 }
      );
    }
  }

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
