import { Resend } from "resend";
import { db } from "@/lib/db";
import { SITE_CONFIG } from "@/lib/constants";

/*
 * Registry contribution emails (Resend — optional, OFF by default).
 *
 * Couple currently thanks guests on WhatsApp. Call sites still invoke this on
 * first PAID; sending only runs when SEND_REGISTRY_THANK_YOU=true plus Resend env.
 *
 * Trigger paths: webhook / return-URL verify / admin “Confirm paid”.
 * Idempotent via Pledge.thankYouSentAt.
 *
 * Env:
 *   SEND_REGISTRY_THANK_YOU=true  — master switch (default: off)
 *   RESEND_API_KEY, RSVP_EMAIL_FROM, RSVP_EMAIL_TO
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
/** Master switch — off unless explicitly "true" (couple uses WhatsApp thanks for now). */
export function isRegistryThankYouEmailEnabled(): boolean {
  return process.env.SEND_REGISTRY_THANK_YOU?.trim().toLowerCase() === "true";
}

export async function sendPledgePaidEmails(pledgeId: string): Promise<{
  sent: boolean;
  skipped?: string;
}> {
  try {
    if (!isRegistryThankYouEmailEnabled()) {
      return { sent: false, skipped: "feature_disabled" };
    }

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
    const guestEmail = pledge.guestEmail?.trim();

    if (!guestEmail) {
      // Phone-only pledge — couple alert only (if configured)
      const alertTo = coupleTo();
      if (alertTo) {
        await resend.emails.send({
          from,
          to: alertTo,
          subject: `Registry gift received — ${pledge.guestName}`,
          text: [
            `New paid contribution (no email on file):`,
            ``,
            `Guest: ${pledge.guestName}`,
            pledge.guestPhone ? `Phone: ${pledge.guestPhone}` : null,
            `Gift: ${gift}`,
            `Amount: ${amount} (${shares})`,
          ]
            .filter(Boolean)
            .join("\n"),
        });
      }
      await db.pledge.update({
        where: { id: pledge.id },
        data: { thankYouSentAt: new Date() },
      });
      return { sent: true, skipped: "no_guest_email" };
    }

    const guestResult = await resend.emails.send({
      from,
      to: guestEmail,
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
          guestEmail ? `Email: ${guestEmail}` : null,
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
