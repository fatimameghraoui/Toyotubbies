"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { useDemo } from "@/components/client-side/demo-store";
import { PageHeader } from "@/components/client-side/headers";
import { QIcon } from "@/components/client-side/icon";
import { QButton, QButtonLink } from "@/components/client-side/q-button";
import { ScheduleList } from "@/components/client-side/schedule-list";
import { BottomActions, Screen, ScreenBody } from "@/components/client-side/screen";
import type { ApiError } from "@/lib/client-side/state";
import type { OfferView, PlanMonths } from "@/lib/caisse/types";
import { copy } from "@/lib/client-side/copy";
import { formatDa } from "@/lib/client-side/format";
import { overdue } from "@/lib/client-side/ledger";
import { buildPlan, todayIso } from "@/lib/mock/client-side";
import { cn } from "@/lib/utils";

// Figma C07 · Offre et consentement — opened by scanning the cashier's QR (M04). Real sale from the
// API; the client picks 3/4/5 months and consents explicitly. Accepting creates the plan, then the
// client pays the down payment (Chargily or Qist balance) on /payer.
const t = copy.offer;

export default function OfferPage() {
  const code = String(useParams<{ code: string }>().code ?? "").toUpperCase();
  const router = useRouter();
  const { plans, acceptOffer } = useDemo();
  const [offer, setOffer] = useState<OfferView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [months, setMonths] = useState<PlanMonths>(3);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [acceptError, setAcceptError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/client/offers/${encodeURIComponent(code)}`, { cache: "no-store" });
      const body = (await res.json()) as OfferView | ApiError;
      if (!res.ok) setError((body as ApiError).message);
      else setOffer(body as OfferView);
    } catch {
      setError(copy.common.networkError);
    }
  }, [code]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch the scanned offer once
    void load();
  }, [load]);

  const preview = useMemo(
    () =>
      offer
        ? buildPlan({
            id: offer.id.replace(/^QV-/, "QI-"),
            storeId: "",
            merchant: offer.storeName,
            product: offer.productName,
            totalDa: offer.priceDa,
            months,
            startDate: todayIso(),
          })
        : null,
    [offer, months],
  );

  async function accept() {
    if (!offer || busy) return;
    setBusy(true);
    setAcceptError(null);
    const r = await acceptOffer(offer.id, months);
    if (r.ok) router.push(`/client-side/payer?echeance=${encodeURIComponent(r.downPaymentInstallmentId)}`);
    else {
      setAcceptError(r.message);
      setBusy(false);
    }
  }

  if (error || !offer || !preview) {
    return (
      <Screen>
        <PageHeader title={t.title} backHref="/client-side/scanner" />
        <ScreenBody className="items-center justify-center gap-4 text-center" >
          {error ? (
            <>
              <p className="text-[17px] leading-[23px] font-semibold text-qist-ink">{error}</p>
              <QButtonLink href="/client-side/scanner" variant="outline" size="sm">
                {t.scanAgain}
              </QButtonLink>
            </>
          ) : (
            <span aria-hidden className="size-10 animate-spin rounded-full border-4 border-qist-primary-soft border-t-qist-primary" />
          )}
        </ScreenBody>
      </Screen>
    );
  }

  const late = overdue(plans)[0];
  const closed =
    offer.status === "canceled" ? t.canceled : offer.status === "expired" ? t.expired : offer.status === "accepted" || offer.status === "paid" ? t.alreadyAccepted : null;
  const blocked =
    offer.block === "late_installment"
      ? { body: t.blockedLate, href: late ? `/client-side/payer?echeance=${late.installment.id}` : "/client-side/plans", cta: copy.scanner.seeLate }
      : offer.block === "card_frozen"
        ? { body: t.blockedFrozen, href: "/client-side/carte", cta: copy.scanner.goHome }
        : offer.block === "cap_exceeded"
          ? { body: t.blockedCap(formatDa(offer.availableCapDa)), href: "/client-side/plans", cta: copy.pay.backToPlans }
          : null;
  const canAccept = !closed && !blocked;

  return (
    <Screen>
      <PageHeader title={t.title} backHref="/client-side/scanner" />
      <ScreenBody className="gap-3 pt-1 pb-4">
        <section className="flex w-full items-center gap-3 rounded-qist-card border border-qist-line bg-qist-surface p-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-qist-field bg-qist-primary-soft text-qist-primary">
            <ShoppingBag size={22} strokeWidth={2} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] leading-[21px] font-semibold text-qist-ink">{offer.productName}</p>
            <p className="truncate text-xs leading-[17px] text-qist-muted">
              {offer.storeName} · {offer.storeCommune} · {offer.id}
            </p>
          </div>
          <p className="shrink-0 text-[17px] leading-[23px] font-semibold text-qist-ink">{formatDa(offer.priceDa)}</p>
        </section>

        {closed ? (
          <section role="alert" className="flex w-full flex-col items-start gap-3 rounded-qist-card bg-qist-danger-soft p-[15px]">
            <p className="text-sm leading-[19px] text-qist-ink">{closed}</p>
            <QButtonLink href="/client-side/plans" size="compact">
              {copy.pay.backToPlans}
            </QButtonLink>
          </section>
        ) : blocked ? (
          <section role="alert" className="flex w-full flex-col items-start gap-3 rounded-qist-card bg-qist-danger-soft p-[15px]">
            <h2 className="text-[17px] leading-[22px] font-semibold text-qist-danger">{t.blockedTitle}</h2>
            <p className="text-sm leading-[19px] text-qist-ink">{blocked.body}</p>
            <QButtonLink href={blocked.href} size="compact">
              {blocked.cta}
            </QButtonLink>
          </section>
        ) : (
          <>
            <p className="text-[13px] leading-[18px] text-qist-muted">{t.intro(formatDa(offer.downPaymentDa))}</p>
            <fieldset className="flex w-full flex-col gap-2.5">
              <legend className="sr-only">{t.chooseLegend}</legend>
              {offer.options.map((o) => {
                const selected = o.months === months;
                return (
                  <label
                    key={o.months}
                    className={cn(
                      "flex w-full cursor-pointer flex-col gap-1.5 rounded-qist-card p-3.5 has-focus-visible:ring-3 has-focus-visible:ring-qist-primary-ring",
                      selected ? "border-2 border-qist-primary bg-qist-primary-soft" : "border border-qist-line bg-qist-surface",
                    )}
                  >
                    <input type="radio" name="months" value={o.months} checked={selected} onChange={() => setMonths(o.months)} className="sr-only" />
                    <span className="flex items-center justify-between">
                      <span className="text-[15px] leading-[21px] font-semibold text-qist-ink">{t.optionTitle(o.months)}</span>
                      {selected ? (
                        <QIcon name="radio-selected" size={18} />
                      ) : (
                        <span aria-hidden className="size-[18px] rounded-full border border-qist-muted bg-qist-surface" />
                      )}
                    </span>
                    <span className="flex items-baseline gap-1.5">
                      <span className={cn("text-[26px] leading-[31px] font-semibold", selected ? "text-qist-primary" : "text-qist-ink")}>
                        {formatDa(o.monthlyDa)}
                      </span>
                      <span className="text-[13px] text-qist-muted">{t.perMonth}</span>
                    </span>
                    <span className="flex justify-between text-[13px] leading-[18px]">
                      <span className="text-qist-muted">{t.totalIncl}</span>
                      <span className="font-medium text-qist-ink">{formatDa(offer.priceDa)}</span>
                    </span>
                    <span className="flex justify-between text-[13px] leading-[18px]">
                      <span className="text-qist-muted">{t.fees}</span>
                      <span className="font-medium text-qist-ink">{t.zeroFees}</span>
                    </span>
                  </label>
                );
              })}
            </fieldset>

            <details className="group w-full rounded-qist-card border border-qist-line bg-qist-surface p-3.5">
              <summary className="cursor-pointer list-none text-sm leading-[19px] font-semibold text-qist-link">
                {t.seeSchedule} <span className="inline-block transition-transform group-open:rotate-180">⌄</span>
              </summary>
              <div className="mt-2.5">
                <ScheduleList plan={preview} />
              </div>
            </details>

            <div className="flex w-full items-center justify-between rounded-qist-field border border-qist-line bg-qist-surface px-3 py-2.5 text-[13px] leading-[18px]">
              <span className="flex items-center gap-2 font-semibold text-qist-ink">
                <QIcon name="card-red" size={16} />
                {t.payWith}
              </span>
              <span className="text-qist-muted">{t.capAfter(formatDa(offer.availableCapDa - (offer.priceDa - offer.downPaymentDa)))}</span>
            </div>

            <label className="flex w-full cursor-pointer items-start gap-2.5 rounded-qist-field border border-qist-line bg-qist-surface p-3 has-focus-visible:ring-3 has-focus-visible:ring-qist-primary-ring">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 accent-qist-primary"
              />
              <span className="text-sm leading-[19px] text-qist-ink">{t.consent}</span>
            </label>
          </>
        )}
      </ScreenBody>

      {canAccept ? (
        <BottomActions className="gap-1.5">
          <div className="flex w-full items-center justify-between rounded-qist-field bg-qist-primary-soft px-3 py-2">
            <span className="text-[13px] leading-[18px] text-qist-ink">{t.totalIncl}</span>
            <span className="text-[15px] font-semibold text-qist-ink">{formatDa(offer.priceDa)}</span>
          </div>
          {acceptError ? (
            <p role="alert" className="rounded-qist-field bg-qist-danger-soft px-3 py-2 text-[13px] leading-[18px] text-qist-danger">
              {acceptError}
            </p>
          ) : null}
          <QButton onClick={accept} disabled={!consent || busy}>
            {busy ? t.accepting : t.accept(formatDa(offer.downPaymentDa))}
          </QButton>
        </BottomActions>
      ) : null}
    </Screen>
  );
}
