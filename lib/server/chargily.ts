// Chargily Pay V2 (https://dev.chargily.com/pay-v2) — Algerian payment gateway for EDAHABIA (Algérie
// Poste) and CIB (SATIM) cards. Server code only: the secret key never reaches the browser.
import { createHmac, timingSafeEqual } from "node:crypto";

const BASE_URL = {
  test: "https://pay.chargily.net/test/api/v2",
  live: "https://pay.chargily.net/api/v2",
} as const;

export type ChargilyMode = keyof typeof BASE_URL;
export type CheckoutStatus = "pending" | "processing" | "paid" | "failed" | "canceled";

export type Checkout = {
  id: string;
  livemode: boolean;
  amount: number;
  currency: string;
  status: CheckoutStatus;
  checkout_url: string;
  metadata: Record<string, string> | null;
};

export type ChargilyEvent = { id: string; type: string; data: Checkout };

/** The API needs the SECRET key (test_sk_ / live_sk_). The public key (…_pk_) is refused with 401. */
export function isPublicKey(key: string): boolean {
  return /^(test|live)_pk_/.test(key);
}

export function chargilyConfig(): { secretKey: string; mode: ChargilyMode } | null {
  const secretKey = process.env.CHARGILY_SECRET_KEY?.trim();
  if (!secretKey) return null;
  // Live mode only when explicitly asked for AND a live key is used.
  const mode: ChargilyMode = process.env.CHARGILY_MODE === "live" && !secretKey.startsWith("test_") ? "live" : "test";
  return { secretKey, mode };
}

async function call<T>(path: string, init: { method: "GET" | "POST"; body?: unknown }): Promise<T> {
  const cfg = chargilyConfig();
  if (!cfg) throw new Error("CHARGILY_SECRET_KEY is not set");
  const res = await fetch(`${BASE_URL[cfg.mode]}${path}`, {
    method: init.method,
    headers: {
      Authorization: `Bearer ${cfg.secretKey}`,
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new ChargilyError(res.status, text.slice(0, 500));
  }
  return (await res.json()) as T;
}

export class ChargilyError extends Error {
  constructor(
    public status: number,
    public body: string,
  ) {
    super(`Chargily API ${status}: ${body}`);
  }
}

export function createCheckout(input: {
  amountDa: number;
  method: "edahabia" | "cib";
  successUrl: string;
  failureUrl: string;
  webhookUrl?: string;
  description: string;
  paymentId: string;
}): Promise<Checkout> {
  return call<Checkout>("/checkouts", {
    method: "POST",
    body: {
      amount: input.amountDa,
      currency: "dzd",
      payment_method: input.method,
      success_url: input.successUrl,
      failure_url: input.failureUrl,
      ...(input.webhookUrl ? { webhook_endpoint: input.webhookUrl } : {}),
      description: input.description,
      locale: "fr",
      // The client pays 0 DA fees (Qist's promise); Chargily's fees are on Qist.
      chargily_pay_fees_allocation: "merchant",
      metadata: { payment_id: input.paymentId },
    },
  });
}

export function retrieveCheckout(checkoutId: string): Promise<Checkout> {
  return call<Checkout>(`/checkouts/${encodeURIComponent(checkoutId)}`, { method: "GET" });
}

/** Webhook authenticity: header `signature` = hex HMAC-SHA256 of the raw body, keyed with the secret key. */
export function verifySignature(rawBody: string, signature: string | null): boolean {
  const cfg = chargilyConfig();
  if (!cfg || !signature) return false;
  const expected = createHmac("sha256", cfg.secretKey).update(rawBody, "utf8").digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature.trim(), "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
