"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ApiError, ClientState, PaymentMethod, SupportRequest } from "@/lib/client-side/state";

// Client state = what the server (Neon) says. No local copy of the data: every action is sent to the
// API, and the screens show the server's answer. Card payments leave the app for Chargily.

export type { PaymentMethod, SupportRequest };

export type LoadStatus = "loading" | "ready" | "error";

export type DemoState = ClientState & {
  status: LoadStatus;
  /** Short confirmation shown once in the app shell after an action. */
  notice: string | null;
};

const EMPTY: DemoState = {
  profile: { id: "", firstName: "", lastName: "", phoneDigits: "", wilaya: "", levelCapDa: 0, isDemo: false },
  plans: [],
  balanceDa: 0,
  frozen: false,
  transactions: [],
  notifications: [],
  readNotificationIds: [],
  requests: [],
  status: "loading",
  notice: null,
};

export type ActionResult = { ok: true } | { ok: false; message: string };
export type CheckoutResult = { ok: true; checkoutUrl: string } | { ok: false; message: string };

type Actions = {
  reload: () => Promise<void>;
  reset: () => Promise<ActionResult>;
  /** Sign-up: creates an empty account on the server; the browser then uses it (cookie). */
  signup: (input: { firstName: string; lastName: string; phoneDigits: string; wilaya: string }) => Promise<ActionResult>;
  /** "J’ai déjà un compte": opens the account of this phone number. */
  login: (phoneDigits: string) => Promise<ActionResult>;
  /** Deletes this browser's own account (not the demo one). */
  deleteAccount: () => Promise<ActionResult>;
  payFromBalance: (installmentId: string) => Promise<ActionResult>;
  startCardPayment: (
    input: { kind: "installment"; installmentId: string } | { kind: "topup"; amountDa: number },
    method: "EDAHABIA" | "CIB",
  ) => Promise<CheckoutResult>;
  /** Accepts a scanned sale (QV-…) for 3/4/5 months; returns the down-payment installment to pay. */
  acceptOffer: (
    saleCode: string,
    months: number,
  ) => Promise<{ ok: true; planId: string; downPaymentInstallmentId: string } | { ok: false; message: string }>;
  toggleFrozen: () => Promise<ActionResult>;
  request: (kind: SupportRequest) => Promise<ActionResult>;
  markRead: (ids: string[]) => Promise<ActionResult>;
  notify: (message: string | null) => void;
};

const DemoContext = createContext<(DemoState & Actions) | null>(null);

const NETWORK_ERROR = "Connexion au serveur impossible. Vérifiez votre réseau et réessayez.";

async function api<T>(path: string, body?: unknown): Promise<{ ok: true; data: T } | { ok: false; message: string }> {
  try {
    const res = await fetch(`/api/client/${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
    if (res.ok) return { ok: true, data: (await res.json()) as T };
    const err = (await res.json().catch(() => null)) as ApiError | null;
    return { ok: false, message: err?.message ?? `Erreur serveur (${res.status}).` };
  } catch {
    return { ok: false, message: NETWORK_ERROR };
  }
}

export function DemoStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DemoState>(EMPTY);

  const reload = useCallback(async () => {
    const r = await api<ClientState>("state");
    setState((s) => (r.ok ? { ...s, ...r.data, status: "ready" } : { ...s, status: "error", notice: r.message }));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial load from the API
    void reload();
  }, [reload]);

  /** Sends an action; on success the server's state replaces ours. Errors go to the toast unless the
   * screen shows them itself (`inline`). */
  const run = useCallback(async (path: string, body: unknown, inline = false): Promise<ActionResult> => {
    const r = await api<ClientState>(path, body);
    if (!r.ok) {
      if (!inline) setState((s) => ({ ...s, notice: r.message }));
      return r;
    }
    setState((s) => ({ ...s, ...r.data, status: "ready" }));
    return { ok: true };
  }, []);

  const actions = useMemo<Omit<Actions, "toggleFrozen">>(
    () => ({
      reload,
      reset: () => run("reset", {}),
      signup: (input) => run("signup", input, true),
      login: (phoneDigits) => run("login", { phoneDigits }, true),
      deleteAccount: async () => {
        try {
          const res = await fetch("/api/client/account", { method: "DELETE", cache: "no-store" });
          if (res.ok) {
            setState(EMPTY);
            return { ok: true };
          }
          const err = (await res.json().catch(() => null)) as ApiError | null;
          return { ok: false, message: err?.message ?? `Erreur serveur (${res.status}).` };
        } catch {
          return { ok: false, message: NETWORK_ERROR };
        }
      },
      payFromBalance: (installmentId) => run(`installments/${encodeURIComponent(installmentId)}/pay`, {}, true),
      startCardPayment: async (input, method) => {
        const r = await api<{ paymentId: string; checkoutUrl: string }>("payments", { ...input, method });
        return r.ok ? { ok: true, checkoutUrl: r.data.checkoutUrl } : r;
      },
      acceptOffer: async (saleCode, months) => {
        const r = await api<{ planId: string; downPaymentInstallmentId: string }>(
          `offers/${encodeURIComponent(saleCode)}/accept`,
          { months, consent: true },
        );
        if (!r.ok) return r;
        await reload();
        return { ok: true, ...r.data };
      },
      request: (kind) => run("requests", { kind }),
      markRead: (ids) => run("notifications/read", { ids }),
      notify: (message) => setState((s) => ({ ...s, notice: message })),
    }),
    [reload, run],
  );

  const toggleFrozen = useCallback(() => run("freeze", { frozen: !state.frozen }), [run, state.frozen]);

  const value = useMemo(() => ({ ...state, ...actions, toggleFrozen }), [state, actions, toggleFrozen]);
  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const store = useContext(DemoContext);
  if (!store) throw new Error("useDemo must be used inside <DemoStoreProvider>");
  return store;
}
