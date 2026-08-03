import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";
import { SITE_CONFIG } from "@/lib/constants";
import { db } from "@/lib/db";

/*
 * POST /api/rsvp
 *
 * Primary flow (always runs):
 *   1. Validate form data (mirrors the Zod schema in RSVPSection.tsx)
 *   2. Save the Rsvp record to MongoDB
 *   3. Create an AdminNotification (type "rsvp") — visible at /admin/messages
 *
 * Optional (only if RESEND_API_KEY is configured in .env.local):
 *   4. Email a copy to the couple (RSVP_EMAIL_TO)
 *   5. Email a confirmation to the guest (if SEND_GUEST_CONFIRMATION=true)
 *
 * Email failures never fail the request — the DB record is the source of truth.
 *
 * Frontend contract (RSVPSection.tsx):
 *   Request:  { firstName, lastName, email, phone?, attending, guestCount?,
 *               mealPreference?, dietaryRestrictions?, message? }
 *   Response: 200 { success: true } | 400/500 { error: string }
 */

const rsvpSchema = z.object({
  firstName: z.string().min(1).max(60),
  lastName: z.string().min(1).max(60),
  email: z.string().email(),
  phone: z.string().max(25).optional(),
  attending: z.enum(["yes", "no"]),
  guestCount: z.coerce.number().min(1).max(5).optional(),
  mealPreference: z.enum(["chicken", "fish", "vegetarian", "vegan", "no_preference"]).optional(),
  dietaryRestrictions: z.string().max(200).optional(),
  message: z.string().max(500).optional(),
});

const MEAL_LABELS: Record<string, string> = {
  chicken: "Chicken",
  fish: "Fish",
  vegetarian: "Vegetarian",
  vegan: "Vegan",
  no_preference: "No Preference",
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const parsed = rsvpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid form data. Please check your entries and try again." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const isAttending = data.attending === "yes";
    const fullName = `${data.firstName} ${data.lastName}`;

    /* ── 1. Persist to DB (source of truth) ── */
    const rsvp = await db.rsvp.create({
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone?.trim() || null, // Empty string → null
        attending: data.attending,
        guestCount: data.guestCount ?? null,
        mealPref: data.mealPreference ?? null,
        dietary: data.dietaryRestrictions ?? null,
        message: data.message ?? null,
      },
    });

    /* ── 2. Internal notification for the admin inbox ── */
    await db.adminNotification.create({
      data: {
        type: "rsvp",
        title: isAttending
          ? `New RSVP — ${fullName} (attending, ${data.guestCount ?? 1} guest${(data.guestCount ?? 1) > 1 ? "s" : ""})`
          : `RSVP Decline — ${fullName}`,
        body: data.message ?? null,
        relatedId: rsvp.id,
      },
    });

    /* ── 3. Optional emails (never fail the request) ── */
    try {
      await sendOptionalEmails(data, isAttending, fullName);
    } catch (emailErr) {
      console.error("[RSVP] Email send failed (RSVP was saved):", emailErr);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[RSVP API] Unexpected error:", error);
    return NextResponse.json(
      { error: "Something went wrong on our end. Please try again or contact us directly." },
      { status: 500 }
    );
  }
}

/* ── Optional Resend emails — skipped silently when not configured ── */
async function sendOptionalEmails(
  data: z.infer<typeof rsvpSchema>,
  isAttending: boolean,
  fullName: string
) {
  const apiKey = process.env.RESEND_API_KEY;
  const emailTo = process.env.RSVP_EMAIL_TO;
  const emailFrom = process.env.RSVP_EMAIL_FROM;

  if (!apiKey || apiKey === "re_your_resend_api_key_here" || !emailTo || !emailFrom) {
    return; // Not configured — internal notification is the primary channel
  }

  const resend = new Resend(apiKey);

  const coupleEmailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: Georgia, serif; background: #1a0533; color: #fde68a; margin: 0; padding: 0; }
    .container { max-width: 560px; margin: 0 auto; padding: 40px 32px; }
    .header { text-align: center; padding-bottom: 24px; border-bottom: 1px solid rgba(245,158,11,0.3); margin-bottom: 24px; }
    .title { font-size: 28px; color: #fbbf24; margin: 0 0 4px; }
    .subtitle { font-size: 13px; color: rgba(253,230,138,0.5); letter-spacing: 0.2em; text-transform: uppercase; }
    .badge { display: inline-block; padding: 4px 16px; border-radius: 20px; font-size: 13px; letter-spacing: 0.1em; margin-bottom: 20px; }
    .badge-yes { background: rgba(245,158,11,0.2); border: 1px solid rgba(245,158,11,0.4); color: #fbbf24; }
    .badge-no { background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.15); color: rgba(253,230,138,0.6); }
    .row { display: flex; gap: 8px; margin-bottom: 12px; }
    .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.15em; color: rgba(253,230,138,0.45); min-width: 110px; padding-top: 2px; }
    .value { font-size: 15px; color: rgba(253,230,138,0.85); }
    .note { margin-top: 24px; padding: 16px; background: rgba(255,255,255,0.04); border-radius: 12px; border: 1px solid rgba(255,255,255,0.08); }
    .note p { margin: 0; font-size: 14px; color: rgba(253,230,138,0.6); line-height: 1.7; font-style: italic; }
    .footer { margin-top: 32px; text-align: center; font-size: 11px; color: rgba(253,230,138,0.25); }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <p class="title">${SITE_CONFIG.couple.combinedName}</p>
      <p class="subtitle">New RSVP Received</p>
    </div>

    <div style="text-align:center;margin-bottom:20px;">
      <span class="badge ${isAttending ? "badge-yes" : "badge-no"}">
        ${isAttending ? "✨ Attending" : "Regretfully Declining"}
      </span>
    </div>

    <div class="row"><span class="label">Name</span><span class="value">${fullName}</span></div>
    <div class="row"><span class="label">Email</span><span class="value">${data.email}</span></div>
    ${data.phone ? `<div class="row"><span class="label">Phone</span><span class="value">${data.phone}</span></div>` : ""}
    ${isAttending ? `
    <div class="row"><span class="label">Guests</span><span class="value">${data.guestCount ?? 1}</span></div>
    <div class="row"><span class="label">Meal</span><span class="value">${MEAL_LABELS[data.mealPreference ?? "no_preference"]}</span></div>
    ${data.dietaryRestrictions ? `<div class="row"><span class="label">Dietary</span><span class="value">${data.dietaryRestrictions}</span></div>` : ""}
    ` : ""}

    ${data.message ? `
    <div class="note">
      <p>${data.message}</p>
    </div>
    ` : ""}

    <div class="footer">Sent from your anniversary invite — ${new Date().toLocaleDateString()}</div>
  </div>
</body>
</html>
`;

  await resend.emails.send({
    from: emailFrom,
    to: emailTo,
    subject: `${isAttending ? "✨ New RSVP" : "RSVP Decline"} — ${fullName}`,
    html: coupleEmailHtml,
    replyTo: data.email,
  });

  /* Optional guest confirmation */
  if (process.env.SEND_GUEST_CONFIRMATION === "true") {
    const guestEmailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: Georgia, serif; background: #1a0533; color: #fde68a; margin: 0; padding: 0; }
    .container { max-width: 520px; margin: 0 auto; padding: 40px 32px; text-align: center; }
    .names { font-size: 36px; color: #fbbf24; margin-bottom: 4px; }
    .subtitle { font-size: 12px; text-transform: uppercase; letter-spacing: 0.25em; color: rgba(253,230,138,0.4); }
    .message { margin: 32px 0; font-size: 16px; color: rgba(253,230,138,0.75); line-height: 1.8; }
    .detail { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 16px; margin: 20px 0; font-size: 14px; color: rgba(253,230,138,0.65); }
    .footer { margin-top: 32px; font-size: 11px; color: rgba(253,230,138,0.2); }
  </style>
</head>
<body>
  <div class="container">
    <p class="names">${SITE_CONFIG.couple.combinedName}</p>
    <p class="subtitle">${SITE_CONFIG.event.anniversary}th Anniversary Celebration</p>

    <div class="message">
      ${isAttending
        ? `<p>Dear ${data.firstName},</p><p>We are overjoyed that you'll be celebrating with us! We can't wait to see you on <strong>${SITE_CONFIG.event.displayDate}</strong>.</p>`
        : `<p>Dear ${data.firstName},</p><p>Thank you for letting us know. While we will miss you dearly, you will be in our hearts on this special day.</p>`
      }
    </div>

    ${isAttending ? `
    <div class="detail">
      <strong>${SITE_CONFIG.event.displayDate}</strong><br/>
      ${SITE_CONFIG.event.venue.name}<br/>
      ${SITE_CONFIG.event.venue.address}<br/>
      Ceremony at ${SITE_CONFIG.event.time.ceremony} · Reception at ${SITE_CONFIG.event.time.reception}
    </div>
    ` : ""}

    <p class="footer">With love, ${SITE_CONFIG.couple.combinedName}</p>
  </div>
</body>
</html>
`;

    await resend.emails.send({
      from: emailFrom,
      to: data.email,
      subject: `${isAttending ? `We'll see you there, ${data.firstName}! 🌸` : `Thank you, ${data.firstName}`} — ${SITE_CONFIG.couple.combinedName}`,
      html: guestEmailHtml,
    });
  }
}
