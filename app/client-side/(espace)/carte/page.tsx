"use client";

import { useState } from "react";
import Link from "next/link";
import { useDemo } from "@/components/client-side/demo-store";
import { QIcon } from "@/components/client-side/icon";
import { QistCard } from "@/components/client-side/qist-card";
import { QButtonLink } from "@/components/client-side/q-button";
import { Divider, Screen } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { formatDa } from "@/lib/client-side/format";
import {
  activePlans,
  availableCapDa,
  dueThisMonthDa,
  formatDayMonth,
  formatShortDate,
  installmentCounts,
  nextDue,
  overdue,
  paymentHabits,
  remainingDa,
} from "@/lib/client-side/ledger";
import { cn } from "@/lib/utils";
import { seedNotifications } from "@/lib/mock/client-side";

// Figma: 06 · Ma carte (21:6086) — home of the client area. Built as designed (virtual card), see
// report note vs spec V0.3. Every amount is derived from the demo plans (lib/client-side/ledger).
const t = copy.card;
const HIDDEN = "•••• DA";

const tile =
  "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-qist-card border border-qist-line p-[7px] text-xs leading-[17px] font-semibold text-qist-ink focus-visible:ring-3 focus-visible:ring-qist-primary-ring";
const iconButton =
  "relative flex size-9 items-center justify-center rounded-qist-field bg-qist-surface focus-visible:ring-3 focus-visible:ring-qist-primary-ring";

export default function CardPage() {
  const { plans, balanceDa, frozen, toggleFrozen, readNotificationIds } = useDemo();
  const [hidden, setHidden] = useState(false);
  const amount = (value: number) => (hidden ? HIDDEN : formatDa(value));

  const late = overdue(plans);
  const lateTotal = late.reduce((s, i) => s + i.installment.amountDa, 0);
  const next = nextDue(plans);
  const counts = installmentCounts(plans);
  const habits = paymentHabits(plans);
  const unread = seedNotifications.filter((n) => !readNotificationIds.includes(n.id)).length;

  return (
    <Screen>
      <header className="mb-1.5 flex h-[46px] w-full shrink-0 items-center justify-between px-5">
        <h1 className="text-2xl leading-[34px] font-semibold text-qist-ink">{t.title}</h1>
        <div className="flex items-center gap-2">
          <Link href="/client-side/notifications" aria-label={copy.notifications.open(unread)} className={iconButton}>
            <QIcon name="bell" size={19} />
            {unread ? (
              <span aria-hidden className="absolute top-1.5 end-1.5 size-2 rounded-full border border-qist-surface bg-qist-primary" />
            ) : null}
          </Link>
          <button
            type="button"
            onClick={() => setHidden((h) => !h)}
            aria-pressed={hidden}
            aria-label={t.toggleAmounts}
            className={iconButton}
          >
            <QIcon name="eye" size={19} />
          </button>
        </div>
      </header>

      <main className="flex w-full flex-1 flex-col gap-3 px-5 py-2 pb-4">
        <QistCard frozen={frozen} />

        <section className="flex w-full flex-col gap-[3px] rounded-qist-card border border-qist-line bg-qist-surface p-3">
          <p className="text-[13px] leading-[18px] text-qist-muted">{t.balance}</p>
          <p className="text-[32px] leading-[38px] font-semibold text-qist-ink">{amount(balanceDa)}</p>
          <Divider />
          <div className="flex w-full items-center justify-between gap-2">
            <p className="text-[13px] leading-[18px] text-qist-muted">{t.available}</p>
            <p className="text-[15px] leading-[21px] font-semibold whitespace-nowrap text-qist-ink">
              {amount(availableCapDa(plans))}
            </p>
          </div>
        </section>

        <div className="flex w-full items-center gap-2">
          <Link href="/client-side/recharger" className={cn(tile, "bg-qist-surface")}>
            <QIcon name="plus-red" size={19} />
            {t.topUp}
          </Link>
          <button
            type="button"
            onClick={toggleFrozen}
            aria-pressed={frozen}
            className={cn(tile, frozen ? "border-qist-primary bg-qist-primary-soft" : "bg-qist-surface")}
          >
            <QIcon name="snow" size={19} />
            {t.freeze}
          </button>
        </div>
        {frozen ? <p className="text-xs leading-[17px] text-qist-muted">{t.frozenNote}</p> : null}

        {late.length ? (
          <section className="flex w-full flex-col gap-1.5 rounded-qist-card bg-qist-danger-soft p-[13px]">
            <div className="flex w-full items-center justify-between">
              <p className="text-[15px] leading-[21px] font-semibold text-qist-danger">{t.lateTitle}</p>
              <p className="text-[22px] leading-[31px] font-semibold text-qist-danger">{amount(lateTotal)}</p>
            </div>
            <p className="text-[13px] leading-[18px] text-qist-ink">
              {t.lateDetail(formatDayMonth(late[0].installment.dueDate), late[0].daysLate, late[0].plan.merchant)}
            </p>
            <QButtonLink href={`/client-side/payer?echeance=${late[0].installment.id}`} size="compact" className="mt-1.5">
              {t.settle}
            </QButtonLink>
          </section>
        ) : (
          <section className="flex w-full flex-col gap-1.5 rounded-qist-card border border-qist-line bg-qist-surface p-3">
            <div className="flex w-full items-center justify-between">
              <p className="text-[15px] leading-[21px] text-qist-muted">{t.dueThisMonth}</p>
              <p className="text-[22px] leading-[31px] font-semibold text-qist-ink">{amount(dueThisMonthDa(plans))}</p>
            </div>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={counts.total}
              aria-valuenow={counts.paid}
              aria-label={t.paidCount(counts.paid, counts.total)}
              className="h-1.5 w-full overflow-hidden rounded-full bg-qist-success-soft"
            >
              <div
                className="h-1.5 rounded-full bg-qist-success"
                style={{ width: `${counts.total ? (counts.paid / counts.total) * 100 : 0}%` }}
              />
            </div>
            <p className="text-[13px] leading-[18px] text-qist-muted">{t.paidCount(counts.paid, counts.total)}</p>
            {next ? (
              <>
                <p className="text-xs leading-[17px] font-medium text-qist-muted">
                  {t.nextDue(amount(next.installment.amountDa), formatShortDate(next.installment.dueDate))}
                </p>
                <QButtonLink
                  href={`/client-side/payer?echeance=${next.installment.id}`}
                  size="compact"
                  className="mt-1.5"
                >
                  {t.payNow}
                </QButtonLink>
              </>
            ) : (
              <p className="text-xs leading-[17px] font-medium text-qist-muted">{t.nothingDue}</p>
            )}
          </section>
        )}

        <h2 className="text-xl leading-7 font-semibold text-qist-ink">{t.situation}</h2>
        <dl className="flex w-full items-stretch gap-1.5">
          {[
            { value: `${habits.onTimeRate} %`, label: t.onTime },
            { value: String(activePlans(plans).length), label: t.activePlans },
            { value: amount(remainingDa(plans)), label: t.remaining },
          ].map((s) => (
            <div
              key={s.label}
              className="flex min-w-0 flex-1 flex-col-reverse gap-0.5 rounded-qist-card border border-qist-line bg-qist-surface p-[7px]"
            >
              <dt className="text-xs leading-[17px] text-qist-muted">{s.label}</dt>
              <dd className="text-sm leading-[19px] font-semibold text-qist-ink">{s.value}</dd>
            </div>
          ))}
        </dl>
      </main>
    </Screen>
  );
}
