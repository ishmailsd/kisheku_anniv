import { createHmac, timingSafeEqual, randomUUID } from "crypto";

/*
 * Monime payment helpers — Checkout Sessions API (official docs).
 * https://docs.monime.io/guide/checkout-session/nextjs-app-router
 *
 * Auth (every request):
 *   Authorization: Bearer ${MONIME_ACCESS_TOKEN}
 *   Monime-Space-Id: ${MONIME_SPACE_ID}
 *   Idempotency-Key: <uuid>  (required on POST create)
 *
 * Env vars:
 *   MONIME_ACCESS_TOKEN   — Personal access token (mon_… or mon_test_…)
 *   MONIME_SPACE_ID       — Space id (spc-…)
 *   MONIME_API_URL        — default https://api.monime.io/v1
 *   MONIME_WEBHOOK_SECRET — HMAC secret from webhook create (optional until webhooks live)
 *   NEXT_PUBLIC_APP_URL   — success/cancel redirect base
 *
 * Currency note (Monime docs, Aug 2025 API):
 *   Checkout line-item currency currently supports 'SLE' (Leone) in minor units
 *   (1 SLE = 100). Registry UI still shows SLL + USD for guests; Monime
 *   charges use the leone amount × 100. Card may be enabled later after Monime KYC.
 *
 * Frontend (PledgeModal — Monime only):
 *   POST /api/registry/pledge → POST /api/registry/payment/initiate { pledgeId }
 *   → { paymentUrl, sessionId } → redirect; guest picks Orange / Afrimoney on Monime
 *   → successUrl lands back on the invite; webhook marks pledge PAID
 */

interface InitiatePaymentParams {
  pledgeId: string;
  /** Leone major units (same figure as amountSLL / SLE display). Converted to minor units for Monime. */
  amountLeone: number;
  customerName: string;
  customerEmail: string;
  description: string;
  itemName: string;
}

export interface MonimePaymentSession {
  paymentUrl: string;
  sessionId: string;
  reference: string;
}

export type MonimePaymentStatus = "successful" | "pending" | "failed";

function config() {
  const accessToken = process.env.MONIME_ACCESS_TOKEN;
  const spaceId = process.env.MONIME_SPACE_ID;
  const apiUrl = (process.env.MONIME_API_URL ?? "https://api.monime.io/v1").replace(/\/$/, "");

  if (!accessToken || !spaceId || accessToken.startsWith("your_") || spaceId.startsWith("your_")) {
    throw new Error("Monime is not configured — set MONIME_ACCESS_TOKEN and MONIME_SPACE_ID");
  }

  return { accessToken, spaceId, apiUrl };
}

function monimeHeaders(idempotencyKey?: string): Record<string, string> {
  const { accessToken, spaceId } = config();
  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
    "Monime-Space-Id": spaceId,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
  return headers;
}

/** Leone major units → Monime minor units (cents). */
export function toLeoneMinorUnits(amountLeone: number): number {
  return Math.round(amountLeone * 100);
}

/**
 * Create a Monime Checkout Session and return the hosted redirect URL.
 * Docs: POST /v1/checkout-sessions → result.redirectUrl, result.id
 */
export async function initiateMonimePayment(params: InitiatePaymentParams): Promise<MonimePaymentSession> {
  const { apiUrl } = config();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const successUrl = `${appUrl}/?txRef=${encodeURIComponent(params.pledgeId)}#registry`;
  const cancelUrl = `${appUrl}/?pledgeCancelled=${encodeURIComponent(params.pledgeId)}#registry`;

  const res = await fetch(`${apiUrl}/checkout-sessions`, {
    method: "POST",
    headers: monimeHeaders(randomUUID()),
    body: JSON.stringify({
      name: params.description.slice(0, 150),
      description: params.description.slice(0, 1000),
      reference: params.pledgeId,
      successUrl,
      cancelUrl,
      callbackState: params.pledgeId,
      metadata: {
        pledgeId: params.pledgeId,
        guestEmail: params.customerEmail,
        guestName: params.customerName,
      },
      lineItems: [
        {
          type: "custom",
          name: params.itemName.slice(0, 100),
          price: {
            currency: "SLE",
            value: toLeoneMinorUnits(params.amountLeone),
          },
          quantity: 1,
          reference: params.pledgeId.slice(0, 100),
        },
      ],
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Monime checkout-session create failed (${res.status}): ${text}`);
  }

  const json = await res.json();
  const result = json.result ?? json.data ?? json;
  const paymentUrl: string | undefined = result.redirectUrl ?? result.redirect_url;
  const sessionId: string | undefined = result.id;

  if (!paymentUrl || !sessionId) {
    throw new Error("Monime checkout-session: missing redirectUrl or id in response");
  }

  return { paymentUrl, sessionId, reference: params.pledgeId };
}

/** GET /v1/checkout-sessions/{id} — map session status to our simplified status. */
export async function verifyMonimePayment(sessionId: string): Promise<MonimePaymentStatus> {
  const { apiUrl } = config();

  const res = await fetch(`${apiUrl}/checkout-sessions/${encodeURIComponent(sessionId)}`, {
    headers: monimeHeaders(),
  });

  if (!res.ok) {
    if (res.status === 404) return "failed";
    const text = await res.text().catch(() => "");
    throw new Error(`Monime checkout-session verify failed (${res.status}): ${text}`);
  }

  const json = await res.json();
  const result = json.result ?? json.data ?? json;
  const status: string = String(result.status ?? "").toLowerCase();

  if (["completed", "successful", "success", "paid"].includes(status)) return "successful";
  if (["failed", "cancelled", "canceled", "expired"].includes(status)) return "failed";
  return "pending";
}

/**
 * Verify Monime-Signature (HS256 webhook secret).
 * Call with the RAW body string — do not JSON.parse before verifying.
 * Returns false if secret is unset (webhook not configured yet) or signature missing.
 *
 * Header format may be a raw hex digest or `t=…,v1=…` — we accept both.
 */
export function verifyMonimeWebhook(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.MONIME_WEBHOOK_SECRET;
  if (!secret || !signatureHeader || secret.startsWith("your_")) return false;

  // Stripe-style: t=timestamp,v1=signature
  let provided = signatureHeader.trim();
  const v1 = signatureHeader.match(/(?:^|,)\s*v1=([a-fA-F0-9]+)/);
  if (v1) provided = v1[1];

  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(provided);
  return a.length === b.length && timingSafeEqual(a, b);
}
