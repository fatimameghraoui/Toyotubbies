"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useDemo } from "@/components/client-side/demo-store";
import { QIcon } from "@/components/client-side/icon";
import { QButton, QButtonLink } from "@/components/client-side/q-button";
import { PageHeader } from "@/components/client-side/headers";
import { Screen } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { formatDa } from "@/lib/client-side/format";

// Chargily sends the client back here (success_url / failure_url = /client-side/paiement?id=…).
// We never trust the redirect itself: the server asks Chargily for the checkout status.
const t = copy.pay;
const POLL_MS = 2_000;
const MAX_TRIES = 10;

type View = { id: string; status: "pending" | "paid" | "failed" | "canceled"; amountDa: number; next: string };

function PaymentReturn() {
  const id = useSearchParams().get("id") ?? "";
  const { reload } = useDemo();
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState(0);

  const check = useCallback(async () => {
    try {
      const res = await fetch(`/api/client/payments/${encodeURIComponent(id)}`, { cache: "no-store" });
      const body = (await res.json()) as View & { message?: string };
      if (!res.ok) {
        setError(body.message ?? t.failed);
        return;
      }
      setView(body);
      if (body.status === "paid") await reload();
    } catch {
      setError("Connexion au serveur impossible.");
    } finally {
      setTries((n) => n + 1);
    }
  }, [id, reload]);

  useEffect(() => {
    if (view && view.status !== "pending") return;
    if (error || tries >= MAX_TRIES) return;
    const timer = setTimeout(check, tries === 0 ? 0 : POLL_MS);
    return () => clearTimeout(timer);
  }, [check, tries, view, error]);

  const status = error ? "failed" : view?.status;
  const waiting = !error && (!view || view.status === "pending");

  return (
    <main className="flex w-full flex-1 flex-col items-center justify-center gap-4 px-5 pb-8 text-center">
      {status === "paid" ? (
        <>
          <span className="flex size-16 items-center justify-center rounded-full bg-qist-success-soft">
            <QIcon name="check-green" size={30} />
          </span>
          <p className="text-[22px] leading-[29px] font-semibold text-qist-ink">{t.paid(formatDa(view!.amountDa))}</p>
          <QButtonLink href={view!.next} className="mt-2">
            {t.continue}
          </QButtonLink>
        </>
      ) : waiting && tries < MAX_TRIES ? (
        <>
          <span aria-hidden className="size-10 animate-spin rounded-full border-4 border-qist-primary-soft border-t-qist-primary" />
          <p className="text-sm leading-[19px] text-qist-muted" aria-live="polite">
            {t.checking}
          </p>
        </>
      ) : waiting ? (
        <>
          <p className="text-sm leading-[19px] text-qist-muted">{t.stillPending}</p>
          <QButton variant="outline" size="sm" onClick={() => setTries(0)}>
            {t.retry}
          </QButton>
        </>
      ) : (
        <>
          <p className="text-[17px] leading-[23px] font-semibold text-qist-ink">
            {status === "canceled" ? t.canceled : (error ?? t.failed)}
          </p>
          <QButtonLink href="/client-side/plans" variant="outline" size="sm">
            {t.backToPlans}
          </QButtonLink>
        </>
      )}
    </main>
  );
}

export default function PaymentReturnPage() {
  return (
    <Screen>
      <PageHeader title={t.returnTitle} />
      <Suspense fallback={<div className="flex-1" aria-busy="true" />}>
        <PaymentReturn />
      </Suspense>
    </Screen>
  );
}
