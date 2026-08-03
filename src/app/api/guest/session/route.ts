import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  GUEST_COOKIE,
  SESSION_COOKIE_OPTIONS,
  signGuestSession,
  verifyGuestSession,
} from "@/lib/session";
import {
  GUEST_COOKIE_MAX_AGE,
  GUEST_UPLOAD_MAX_BYTES,
  getGuestUploadCap,
} from "@/lib/guest";

/*
 * POST /api/guest/session  (public)
 *
 * Ensures an anonymous uploader cookie exists.
 * Request (optional): { table?: string }  — from ?table= on the QR link
 * Response: { uploaderId, photoCount, remaining, tableNumber, uploadCap, maxBytes }
 *
 * Frontend: call once on /guest-photos mount before upload.
 * Use uploadCap / remaining from this response — do not hardcode the cap.
 */

export async function POST(req: NextRequest) {
  try {
    let table: string | undefined;
    try {
      const body = await req.json();
      if (typeof body?.table === "string" && body.table.trim()) {
        table = body.table.trim().slice(0, 40);
      }
    } catch {
      /* empty body OK */
    }

    const uploadCap = await getGuestUploadCap();

    const existing = req.cookies.get(GUEST_COOKIE)?.value;
    if (existing) {
      try {
        const payload = await verifyGuestSession(existing);
        const session = await db.guestSession.findUnique({ where: { id: payload.sub } });
        if (session) {
          if (table && !session.tableNumber) {
            await db.guestSession.update({
              where: { id: session.id },
              data: { tableNumber: table },
            });
            session.tableNumber = table;
          }
          return NextResponse.json({
            uploaderId: session.id,
            photoCount: session.photoCount,
            remaining: Math.max(0, uploadCap - session.photoCount),
            tableNumber: session.tableNumber,
            uploadCap,
            maxBytes: GUEST_UPLOAD_MAX_BYTES,
          });
        }
      } catch {
        /* expired — issue a new one */
      }
    }

    const session = await db.guestSession.create({
      data: { tableNumber: table ?? null },
    });

    const token = await signGuestSession({
      sub: session.id,
      table: session.tableNumber ?? undefined,
    });

    const res = NextResponse.json({
      uploaderId: session.id,
      photoCount: 0,
      remaining: uploadCap,
      tableNumber: session.tableNumber,
      uploadCap,
      maxBytes: GUEST_UPLOAD_MAX_BYTES,
    });
    res.cookies.set(GUEST_COOKIE, token, {
      ...SESSION_COOKIE_OPTIONS,
      maxAge: GUEST_COOKIE_MAX_AGE,
    });
    return res;
  } catch (error) {
    console.error("[guest/session]", error);
    return NextResponse.json({ error: "Could not start guest session." }, { status: 500 });
  }
}
