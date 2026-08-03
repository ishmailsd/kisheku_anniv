/*
 * SMS via D7 Networks Messaging API.
 * https://d7networks.com/docs/sms/overview/
 *
 * Currently unused by the guest photo wall (cookie identity). Kept for optional future OTP.
 *
 * Env: D7_API_TOKEN, D7_ORIGINATOR — phones must be E.164 (normalizePhone).
 * When D7_API_TOKEN is unset, messages are logged instead of sent.
 */

interface D7SendResponse {
  request_id?: string;
  status?: string;
  error?: { message?: string };
  message?: string;
}

const D7_SEND_URL = "https://api.d7networks.com/messages/v1/send";

/**
 * Send an SMS to a single E.164 phone number via D7.
 * Throws on configuration delivery-acceptance failure when configured.
 */
export async function sendSMS(to: string, message: string): Promise<void> {
  const token = process.env.D7_API_TOKEN;
  const originator = process.env.D7_ORIGINATOR || "ShekuKish";

  if (!token || token.startsWith("your_")) {
    console.log(`[SMS/D7] Not configured — would send to ${to}: "${message}"`);
    return;
  }

  const res = await fetch(D7_SEND_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      messages: [
        {
          channel: "sms",
          originator,
          recipients: [to],
          content: message,
          msg_type: "text",
          data_coding: "text",
        },
      ],
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`D7 SMS API error ${res.status}: ${text}`);
  }

  const json = (await res.json().catch(() => ({}))) as D7SendResponse;
  if (json.error?.message) {
    throw new Error(`D7 SMS rejected for ${to}: ${json.error.message}`);
  }
}

/** Send the photo-wall OTP SMS. */
export async function sendOTPSMS(phone: string, otp: string): Promise<void> {
  await sendSMS(phone, `Your Sheku & Kish anniversary code is: ${otp}. Valid for 10 minutes.`);
}
