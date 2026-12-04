"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useDemo, type PaymentMethod } from "@/components/client-side/demo-store";
import { PaymentForm } from "@/components/client-side/payment-form";
import { QButtonLink } from "@/components/client-side/q-button";
import { installmentLabel } from "@/components/client-side/schedule-list";
import { Screen } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { formatDa } from "@/lib/client-side/format";
import { findInstallment, formatDayMonth, formatLongDate } from "@/lib/client-side/ledger";

// Pays one installment (?echeance=<id>). Same layout as 07 · Recharger. Qist balance: paid at once on
// the server. EDAHABIA / CIB: real Chargily checkout, then back to /client-side/paiement.
const t = copy.pay;

function PayInstallment() {
  const id = useSearchParams().get("echeance") ?? "";
  const { plans, balanceDa, status, requests, request, payFromBalance, startCardPayment, notify } = useDemo();
  const found = findInstallment(plans, id);

  if (status === "loading") return <div className="flex-1" aria-busy="true" />;
  if (!found || found.installment.paidOn) {
    return (
      <main className="flex w-full flex-1 flex-col items-center justify-center gap-4 px-5 text-center">
        <p className="text-sm leading-[19px] text-qist-muted">{t.notFound}</p>
        <QButtonLink href="/client-side/plans" variant="outline" size="sm">
          {t.backToPlans}
        </QButtonLink>
      </main>
    );
  }

  const { plan, installment, daysLate } = found;
  const enoughBalance = balanceDa >= installment.amountDa;
  const isLate = daysLate > 0;
  const helpSent = requests.includes("review");

  // Late: one screen to settle it (balance if enough, otherwise card) + a way to reach a human.
  const lateNotice = isLate ? (
    <section className="flex w-full flex-col gap-1.5 rounded-qist-card bg-qist-danger-soft p-3">
      <p className="text-sm leading-[19px] font-semibold text-qist-danger">
        {copy.late.banner(formatDayMonth(installment.dueDate), daysLate)}
      </p>
      <p className="text-[13px] leading-[18px] text-qist-ink">{copy.late.pause}</p>
      {helpSent ? (
        <p className="text-xs leading-[17px] font-semibold text-qist-success">{copy.late.helpSent}</p>
      ) : (
        <button
          type="button"
          onClick={() => void request("review")}
          className="self-start text-[13px] leading-[18px] font-semibold text-qist-link underline-offset-2 hover:underline focus-visible:ring-3 focus-visible:ring-qist-primary-ring"
        >
          {copy.late.help}
        </button>
      )}
    </section>
  ) : null;

  return (
    <PaymentForm<PaymentMethod>
      title={t.title}
      heading={t.heading}
      subtitle={t.subtitle(plan.merchant, `${installmentLabel(installment.index, plan.months)} · ${formatLongDate(installment.dueDate)}`)}
      amountLabel={t.amountLabel}
      amountDa={installment.amountDa}
      methods={[
        {
          key: "balance",
          label: t.balance(formatDa(balanceDa)),
          detail: enoughBalance ? t.instant : t.balanceShort,
          disabled: !enoughBalance,
        },
        { key: "EDAHABIA", label: "EDAHABIA", detail: t.byCard },
        { key: "CIB", label: "CIB", detail: t.byCard },
      ]}
      notice={lateNotice}
      submitLabel={t.submit}
      closeHref="/client-side/plans"
      onSubmit={async (method) => {
        if (method === "balance") {
          const r = await payFromBalance(installment.id);
          if (!r.ok) return r;
          notify(t.done(formatDa(installment.amountDa)));
          return { ok: true, next: installment.index === 0 ? `/client-side/plan-actif?plan=${plan.id}` : "/client-side/plans" };
        }
        const r = await startCardPayment({ kind: "installment", installmentId: installment.id }, method);
        return r.ok ? { ok: true, next: r.checkoutUrl, external: true } : r;
      }}
    />
  );
}

export default function PayPage() {
  return (
    <Screen>
      <Suspense fallback={<div className="flex-1" aria-busy="true" />}>
        <PayInstallment />
      </Suspense>
    </Screen>
  );
}
