// Card payments through Chargily: create a checkout, then settle it exactly once — from the signed
// webhook (production) or by asking Chargily for the checkout status when the client comes back
// (works locally too, where Chargily cannot reach the webhook).
import { and, eq, sql } from "drizzle-orm";
import type { Db } from "@/lib/db";
import { schema } from "@/lib/db";
import { findInstallment } from "@/lib/client-side/ledger";
import { TOP_UP_MAX_DA, TOP_UP_MIN_DA } from "@/lib/client-side/state";
import { todayIso } from "@/lib/mock/client-side";
import { currentClientId } from "./session";
import {
  ChargilyError,
  chargilyConfig,
  isPublicKey,
  createCheckout,
  retrieveCheckout,
  verifySignature,
  type ChargilyEvent,
} from "./chargily";
import { ApiFailure, loadState } from "./client-repo";

const { payments, installments, plans, partnerStores } = schema;

export type CardMethod = "EDAHABIA" | "CIB";
export type PaymentStatus = "pending" | "paid" | "failed" | "canceled";
export type PaymentView = {
  id: string;
  status: PaymentStatus;
  kind: "installment" | "topup";
  amountDa: number;
  /** Where the client goes after a successful payment. */
  next: string;
};

type StartInput =
  | { kind: "installment"; installmentId: string; method: CardMethod }
  | { kind: "topup"; amountDa: number; method: CardMethod };

function publicOrigin(requestOrigin: string): string {
  // `||` not `??`: an empty APP_URL="" in .env must fall back to the request origin.
  return (process.env.APP_URL?.trim() || requestOrigin).replace(/\/$/, "");
}

/** Chargily can only call a public HTTPS URL; on localhost we rely on the status check instead. */
function webhookUrl(origin: string): string | undefined {
  const url = new URL(origin);
  if (url.protocol !== "https:" || ["localhost", "127.0.0.1"].includes(url.hostname)) return undefined;
  return `${origin}/api/webhooks/chargily`;
}

export async function startPayment(db: Db, input: StartInput, requestOrigin: string) {
  const cfg = chargilyConfig();
  if (!cfg) {
    throw new ApiFailure(503, "payments_not_configured", "Paiement par carte indisponible : CHARGILY_SECRET_KEY manquante.");
  }
  if (isPublicKey(cfg.secretKey)) {
    throw new ApiFailure(
      503,
      "payments_misconfigured",
      "Clé Chargily incorrecte : c’est la clé publique (…_pk_). Mettez la clé secrète (test_sk_…) dans CHARGILY_SECRET_KEY.",
    );
  }
  const CLIENT_ID = await currentClientId();
  const state = await loadState(db, CLIENT_ID);
  let amountDa: number;
  let description: string;
  let installmentId: string | null = null;

  if (input.kind === "installment") {
    const found = findInstallment(state.plans, input.installmentId);
    if (!found) throw new ApiFailure(404, "not_found", "Échéance introuvable.");
    if (found.installment.paidOn) throw new ApiFailure(409, "already_paid", "Cette échéance est déjà réglée.");
    amountDa = found.installment.amountDa;
    installmentId = found.installment.id;
    description =
      found.installment.index === 0
        ? `Qist · Acompte ${found.plan.merchant} · ${found.plan.product}`
        : `Qist · ${found.plan.merchant} · échéance ${found.installment.index}/${found.plan.months}`;
  } else {
    if (!Number.isInteger(input.amountDa) || input.amountDa < TOP_UP_MIN_DA || input.amountDa > TOP_UP_MAX_DA) {
      throw new ApiFailure(400, "invalid_amount", `Montant entre ${TOP_UP_MIN_DA} et ${TOP_UP_MAX_DA} DA.`);
    }
    amountDa = input.amountDa;
    description = "Qist · Recharge de la carte";
  }

  const id = crypto.randomUUID();
  const origin = publicOrigin(requestOrigin);
  const back = `${origin}/client-side/paiement?id=${id}`;
  await db.insert(payments).values({ id, clientId: CLIENT_ID, kind: input.kind, installmentId, amountDa, method: input.method });

  try {
    const checkout = await createCheckout({
      amountDa,
      method: input.method === "CIB" ? "cib" : "edahabia",
      successUrl: back,
      failureUrl: back,
      webhookUrl: webhookUrl(origin),
      description,
      paymentId: id,
    });
    await db
      .update(payments)
      .set({ checkoutId: checkout.id, checkoutUrl: checkout.checkout_url, livemode: checkout.livemode })
      .where(eq(payments.id, id));
    return { paymentId: id, checkoutUrl: checkout.checkout_url };
  } catch (err) {
    await db.update(payments).set({ status: "failed" }).where(eq(payments.id, id));
    console.error("[chargily] create checkout failed", err instanceof ChargilyError ? err.message : err);
    if (err instanceof ChargilyError && err.status === 401) {
      throw new ApiFailure(502, "provider_auth", "Chargily refuse la clé API (401). Vérifiez CHARGILY_SECRET_KEY et le mode test/live.");
    }
    if (err instanceof ChargilyError && err.status === 422) {
      // Validation error: Chargily's message says which field (useful while integrating).
      let detail = "";
      try {
        detail = (JSON.parse(err.body) as { message?: string }).message ?? "";
      } catch {
        /* not JSON */
      }
      throw new ApiFailure(502, "provider_validation", `Chargily a refusé le paiement${detail ? ` : ${detail}` : "."}`);
    }
    throw new ApiFailure(502, "provider_error", "Chargily n’a pas pu créer le paiement. Réessayez.");
  }
}

/**
 * Marks the payment paid and applies its effect in ONE statement (atomic, idempotent): the
 * `status <> 'paid'` guard makes a second webhook or status check a no-op.
 */
async function settle(db: Db, paymentId: string) {
  const [row] = await db
    .select({ p: payments, inst: installments, plan: plans, store: partnerStores.name })
    .from(payments)
    .leftJoin(installments, eq(payments.installmentId, installments.id))
    .leftJoin(plans, eq(installments.planId, plans.id))
    .leftJoin(partnerStores, eq(plans.storeId, partnerStores.id))
    .where(eq(payments.id, paymentId));
  if (!row || row.p.status === "paid") return;

  const today = todayIso();
  const isTopUp = row.p.kind === "topup";
  const isDownPayment = row.inst?.idx === 0;
  const title = isTopUp ? "Recharge Chargily" : (row.store ?? "Échéance");
  const detail = isTopUp
    ? `Créditée · ${row.p.method}`
    : isDownPayment
      ? `Acompte · ${row.plan?.product ?? ""}`
      : `Échéance ${row.inst?.idx} sur ${row.plan?.months} · ${row.p.method}`;
  const type = isTopUp ? "topup" : isDownPayment ? "purchase" : "installment";
  const signed = isTopUp ? row.p.amountDa : -row.p.amountDa;

  await db.execute(sql`
    with p as (
      update payments set status = 'paid', paid_at = now()
      where id = ${paymentId} and status <> 'paid'
      returning client_id, kind, installment_id, amount_da, method
    ), i as (
      update installments set paid_on = ${today}, method = p.method from p
      where p.kind = 'installment' and installments.id = p.installment_id and installments.paid_on is null
      returning installments.id
    ), c as (
      update clients set balance_da = clients.balance_da + p.amount_da from p
      where p.kind = 'topup' and clients.id = p.client_id
      returning clients.id
    )
    insert into transactions (id, client_id, date, title, detail, amount_da, type)
    select ${crypto.randomUUID()}, p.client_id, ${today}, ${title}, ${detail}, ${signed}, ${type} from p
  `);
}

async function setStatus(db: Db, paymentId: string, status: "failed" | "canceled") {
  await db
    .update(payments)
    .set({ status })
    .where(and(eq(payments.id, paymentId), sql`${payments.status} = 'pending'`));
}

/** Current status; while pending, asks Chargily and settles if the checkout is paid. */
export async function getPayment(db: Db, paymentId: string): Promise<PaymentView> {
  const [p] = await db
    .select()
    .from(payments)
    .where(and(eq(payments.id, paymentId), eq(payments.clientId, await currentClientId())));
  if (!p) throw new ApiFailure(404, "not_found", "Paiement introuvable.");

  let status = p.status as PaymentStatus;
  if (status === "pending" && p.checkoutId && chargilyConfig()) {
    const checkout = await retrieveCheckout(p.checkoutId);
    if (checkout.status === "paid") {
      await settle(db, p.id);
      status = "paid";
    } else if (checkout.status === "failed" || checkout.status === "canceled") {
      await setStatus(db, p.id, checkout.status);
      status = checkout.status;
    }
  }

  let next = "/client-side/carte";
  if (p.kind === "installment" && p.installmentId) {
    const [inst] = await db.select({ idx: installments.idx, planId: installments.planId }).from(installments).where(eq(installments.id, p.installmentId));
    next = inst?.idx === 0 ? `/client-side/plan-actif?plan=${inst.planId}` : "/client-side/plans";
  }
  return { id: p.id, status, kind: p.kind as PaymentView["kind"], amountDa: p.amountDa, next };
}

/** POST /api/webhooks/chargily — verified with the HMAC signature before anything is trusted. */
export async function handleWebhook(db: Db, rawBody: string, signature: string | null) {
  if (!verifySignature(rawBody, signature)) throw new ApiFailure(403, "invalid_signature", "Signature invalide.");
  const event = JSON.parse(rawBody) as ChargilyEvent;
  const checkout = event.data;
  const [p] = await db.select({ id: payments.id }).from(payments).where(eq(payments.checkoutId, checkout.id));
  if (!p) return { received: true };
  if (event.type === "checkout.paid") await settle(db, p.id);
  else if (event.type === "checkout.failed") await setStatus(db, p.id, "failed");
  else if (event.type === "checkout.canceled") await setStatus(db, p.id, "canceled");
  return { received: true };
}
