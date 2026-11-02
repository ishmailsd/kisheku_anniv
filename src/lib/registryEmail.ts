import { Resend } from "resend";
import { db } from "@/lib/db";
import { SITE_CONFIG } from "@/lib/constants";

/*
 * Registry contribution emails (Resend — optional).
 *
 * Trigger: only when a pledge first becomes PAID (webhook, return-URL verify,
 * or admin “Confirm paid”). Idempotent via Pledge.thankYouSentAt.
 *
 * Env (already in .env.example):
 *   RESEND_API_KEY     — required to send; if unset, no-op (payments still work)
 *   RSVP_EMAIL_FROM    — verified sender (or onboarding@resend.dev for tests)
 *   RSVP_EMAIL_TO      — couple alert inbox
 *
 * Frontend: none — called from payment webhook / verify / admin pledges PATCH.
 * Guest form still requires email (phone optional) so thank-yous can send.
 */

function resendClient(): Resend | null {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key || key.startsWith("re_your_") || key === "re_") return null;
  return new Resend(key);
}

function fromAddress(): string | null {
  const from = process.env.RSVP_EMAIL_FROM?.trim();
  if (!from || from.includes("yourdomain") || from.includes("youremail")) return null;
  return from;
}

function coupleTo(): string | null {
  const to = process.env.RSVP_EMAIL_TO?.trim();
  if (!to || to.includes("youremail") || to.includes("couple@email")) return null;
  return to;
}

/**
 * Send guest thank-you + couple alert for a newly PAID pledge.
 * Safe to call on every PAID path — skips if already thanked or Resend unset.
 * Never throws to callers (logs + returns); payment confirmation must not fail.
 */
export async function sendPledgePaidEmails(pledgeId: string): Promise<{
  sent: boolean;
  skipped?: string;
}> {
  try {
    const pledge = await db.pledge.findUnique({
      where: { id: pledgeId },
      include: { item: { select: { name: true } } },
    });

    if (!pledge) return { sent: false, skipped: "not_found" };
    if (pledge.status !== "PAID") return { sent: false, skipped: "not_paid" };
    if (pledge.thankYouSentAt) return { sent: false, skipped: "already_sent" };

    const resend = resendClient();
    const from = fromAddress();
    if (!resend || !from) {
      console.warn(
        "[registryEmail] RESEND_API_KEY / RSVP_EMAIL_FROM not configured — skip thank-you"
      );
      return { sent: false, skipped: "resend_unconfigured" };
    }

    const couple = SITE_CONFIG.couple.combinedName;
    const gift = pledge.item.name;
    const amount = `Le ${pledge.amountSLL.toLocaleString()}`;
    const shares = `${pledge.slots} share${pledge.slots === 1 ? "" : "s"}`;

    const guestResult = await resend.emails.send({
      from,
      to: pledge.guestEmail,
      subject: `Thank you — ${couple}`,
      text: [
        `Dear ${pledge.guestName},`,
        ``,
        `Thank you for your generous gift toward ${gift} (${shares} · ${amount}).`,
        ``,
        `It means so much to us as we celebrate ${SITE_CONFIG.event.anniversary} years together.`,
        ``,
        `With love,`,
        couple,
        SITE_CONFIG.event.displayDate,
      ].join("\n"),
    });

    if (guestResult.error) {
      console.error("[registryEmail] guest thank-you failed", guestResult.error);
      return { sent: false, skipped: "guest_send_failed" };
    }

    const alertTo = coupleTo();
    if (alertTo) {
      const alertResult = await resend.emails.send({
        from,
        to: alertTo,
        subject: `Registry gift received — ${pledge.guestName}`,
        text: [
          `New paid contribution:`,
          ``,
          `Guest: ${pledge.guestName}`,
          `Email: ${pledge.guestEmail}`,
          pledge.guestPhone ? `Phone: ${pledge.guestPhone}` : null,
          `Gift: ${gift}`,
          `Amount: ${amount} (${shares})`,
          pledge.notes ? `Message: ${pledge.notes}` : null,
          ``,
          `Also logged in Admin → Registry → Contributions.`,
        ]
          .filter(Boolean)
          .join("\n"),
      });
      if (alertResult.error) {
        console.error("[registryEmail] couple alert failed", alertResult.error);
        // Guest already thanked — still mark sent so we don't double-thank
      }
    } else {
      console.warn("[registryEmail] RSVP_EMAIL_TO unset — couple alert skipped");
    }

    await db.pledge.update({
      where: { id: pledge.id },
      data: { thankYouSentAt: new Date() },
    });

    return { sent: true };
  } catch (error) {
    console.error("[registryEmail] unexpected", error);
    return { sent: false, skipped: "error" };
  }
}
