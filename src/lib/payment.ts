import { createHmac, timingSafeEqual, randomUUID } from "crypto";
import { appBaseUrl } from "@/lib/appUrl";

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
 *   NEXT_PUBLIC_APP_URL   — success/cancel redirect base (prod default https://shekish.com)
 *
 * Currency: SLE leones in minor units (1 SLE = 100). Guest UI is leone-only.
 * Shares are Le 100 each; line item amount = shares × 100.
 *
 * Frontend (PledgeModal — Monime only):
 *   POST /api/registry/pledge → POST /api/registry/payment/initiate { pledgeId }
 *   → { paymentUrl, sessionId } → redirect; guest picks Orange / Afrimoney on Monime
 *   → successUrl lands back on the invite; webhook marks pledge PAID
 *     only on checkout_session.completed (see parseMonimeWebhookPayload)
 */

interface InitiatePaymentParams {
  pledgeId: string;
  /** Leone major units (same figure as amountSLL / SLE display). Converted to minor units for Monime. */
  amountLeone: number;
  /** Number of Le 100 shares in this pledge (for checkout labels). */
  slots: number;
  /** Per-share leone amount (should be 100). */
  sharePriceLeone: number;
  customerName: string;
  /** Optional — phone-only pledges omit email */
  customerEmail?: string | null;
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
  const appUrl = appBaseUrl();

  const successUrl = `${appUrl}/?txRef=${encodeURIComponent(params.pledgeId)}#registry`;
  const cancelUrl = `${appUrl}/?pledgeCancelled=${encodeURIComponent(params.pledgeId)}#registry`;

  const shareLabel = params.slots === 1 ? "1 share" : `${params.slots} shares`;
  const amountLabel = `Le ${params.amountLeone.toLocaleString()}`;
  // Clear on Monime UI — never look like “pay for the whole gift”
  const lineName = `${shareLabel} · ${params.itemName}`.slice(0, 100);
  const lineDescription =
    `${shareLabel} toward ${params.itemName} at Le ${params.sharePriceLeone.toLocaleString()} each. Total ${amountLabel}.`.slice(
      0,
      500
    );
  const sessionName = `Registry · ${shareLabel} · ${amountLabel}`.slice(0, 150);
  const sessionDescription =
    `Paying ${amountLabel} for ${shareLabel} toward “${params.itemName}” (Le ${params.sharePriceLeone}/share).`.slice(
      0,
      1000
    );

  const res = await fetch(`${apiUrl}/checkout-sessions`, {
    method: "POST",
    headers: monimeHeaders(randomUUID()),
    body: JSON.stringify({
      name: sessionName,
      description: sessionDescription,
      reference: params.pledgeId,
      successUrl,
      cancelUrl,
      callbackState: params.pledgeId,
      metadata: {
        pledgeId: params.pledgeId,
        ...(params.customerEmail ? { guestEmail: params.customerEmail } : {}),
        guestName: params.customerName,
        slots: String(params.slots),
        sharePriceLeone: String(params.sharePriceLeone),
        amountLeone: String(params.amountLeone),
      },
      lineItems: [
        {
          type: "custom",
          name: lineName,
          description: lineDescription,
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
 *
 * Matches Monime’s official scheme (monimejs `verifyWebhookSignature`):
 *   Header:  Monime-Signature: t=<unix>,v1=<base64 HMAC>
 *   Signed:  `${t}_${rawBody}`  (UTF-8)
 *   Digest:  HMAC-SHA256(secret) → 32 bytes, base64 in v1
 *   Clock:   |now - t| ≤ 300 seconds
 *
 * Returns false if secret/header missing or verification fails.
 */
const MONIME_WEBHOOK_TOLERANCE_SEC = 300;

export function verifyMonimeWebhook(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.MONIME_WEBHOOK_SECRET;
  if (!secret || !signatureHeader || secret.startsWith("your_")) return false;

  try {
    const parts = new Map<string, string>();
    for (const segment of signatureHeader.split(",")) {
      const eq = segment.indexOf("=");
      if (eq < 0) return false;
      const key = segment.slice(0, eq).trim();
      const value = segment.slice(eq + 1).trim();
      if (key !== "t" && key !== "v1") return false;
      parts.set(key, value);
    }

    const timestampText = parts.get("t");
    const v1 = parts.get("v1");
    if (!timestampText || !v1) return false;
    if (!/^(0|[1-9]\d*)$/.test(timestampText)) return false;
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(v1)) return false;

    const timestamp = Number(timestampText);
    if (!Number.isSafeInteger(timestamp)) return false;
    const now = Math.floor(Date.now() / 1000);
    if (Math.abs(now - timestamp) > MONIME_WEBHOOK_TOLERANCE_SEC) return false;

    const provided = Buffer.from(v1, "base64");
    if (provided.length !== 32 || provided.toString("base64") !== v1) return false;

    const bodyBuf = Buffer.from(rawBody, "utf8");
    const signed = Buffer.concat([Buffer.from(`${timestampText}_`, "utf8"), bodyBuf]);
    const expected = createHmac("sha256", secret).update(signed).digest();

    return expected.length === provided.length && timingSafeEqual(expected, provided);
  } catch {
    return false;
  }
}

/*
 * Monime webhook envelope (Caph / docs.monime.io/guide/webhook/structure):
 *   { apiVersion, event: { id, name, timestamp }, object: { id, type }, data: { … } }
 *
 * Registry Checkout Session events we act on:
 *   checkout_session.completed  → PAID
 *   checkout_session.expired | cancelled → CANCELLED (if still PENDING)
 * Other events (ussd_otp.*, payment_code.*, payment.processing_completed, …) are ignored.
 */

export type MonimeWebhookOutcome = "paid" | "cancelled" | "ignored";

export interface ParsedMonimeWebhook {
  eventName: string;
  outcome: MonimeWebhookOutcome;
  /** Checkout session id (chs-…) when present */
  sessionId: string;
  /** Our pledge id — we set reference + metadata.pledgeId + callbackState on create */
  pledgeId: string;
  objectType: string;
  status: string;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/** Extract event.name from Monime envelope (falls back to legacy string fields). */
export function parseMonimeEventName(payload: Record<string, unknown>): string {
  const event = payload.event;
  if (typeof event === "string") return event.toLowerCase().trim();
  if (event && typeof event === "object") {
    const name = (event as { name?: unknown }).name;
    if (typeof name === "string") return name.toLowerCase().trim();
  }
  const legacy = payload.type ?? payload.eventType ?? payload.name;
  return typeof legacy === "string" ? legacy.toLowerCase().trim() : "";
}

/**
 * Map a Monime webhook JSON body to a registry action.
 * Does not touch the DB — caller looks up the pledge and updates.
 */
export function parseMonimeWebhookPayload(payload: Record<string, unknown>): ParsedMonimeWebhook {
  const eventName = parseMonimeEventName(payload);
  const object = asRecord(payload.object);
  const data = asRecord(payload.data ?? payload.result);
  const metadata = asRecord(data.metadata);

  const objectType = String(object.type ?? data.type ?? "").toLowerCase();
  const status = String(data.status ?? "").toLowerCase();
  const sessionId = String(data.id ?? object.id ?? data.sessionId ?? "").trim();

  const pledgeId = String(
    metadata.pledgeId ??
      data.reference ??
      data.callbackState ??
      metadata.reference ??
      ""
  ).trim();

  let outcome: MonimeWebhookOutcome = "ignored";

  if (
    eventName === "checkout_session.completed" ||
    (eventName === "" && objectType === "checkout_session" && status === "completed")
  ) {
    outcome = "paid";
  } else if (
    eventName === "checkout_session.expired" ||
    eventName === "checkout_session.cancelled" ||
    eventName === "checkout_session.canceled" ||
    (eventName === "" &&
      objectType === "checkout_session" &&
      (status === "expired" || status === "cancelled" || status === "canceled"))
  ) {
    outcome = "cancelled";
  }

  return { eventName, outcome, sessionId, pledgeId, objectType, status };
}
