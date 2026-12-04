"use client";

import { useState } from "react";
import Link from "next/link";
import { QIcon } from "@/components/client-side/icon";
import { QButtonLink } from "@/components/client-side/q-button";
import { Divider, Screen } from "@/components/client-side/screen";
import { TabBar } from "@/components/client-side/tab-bar";
import { copy } from "@/lib/client-side/copy";
import { formatDa } from "@/lib/client-side/format";
import { cn } from "@/lib/utils";
import { demoCard } from "@/lib/mock/client-side";

// Figma: 06 · Ma carte (21:6086) — built as designed (virtual card), see report note vs spec V0.3.
const t = copy.card;
const HIDDEN = "•••• DA";

const tile =
  "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-qist-card border border-qist-line p-[7px] text-xs leading-[17px] font-semibold text-qist-ink focus-visible:ring-3 focus-visible:ring-qist-primary-ring";

export default function CardPage() {
  const [hidden, setHidden] = useState(false);
  const [frozen, setFrozen] = useState(false);
  const amount = (value: number) => (hidden ? HIDDEN : formatDa(value));
  const progress = (demoCard.installmentsPaid / demoCard.installmentsTotal) * 100;

  return (
    <Screen>
      <header className="flex h-[46px] w-full shrink-0 items-center justify-between px-5 mt-2 mb-1.5">
        <h1 className="text-2xl leading-[34px] font-semibold text-qist-ink">{t.title}</h1>
        <button
          type="button"
          onClick={() => setHidden((h) => !h)}
          aria-pressed={hidden}
          aria-label={t.toggleAmounts}
          className="flex size-9 items-center justify-center rounded-qist-field bg-qist-surface focus-visible:ring-3 focus-visible:ring-qist-primary-ring"
        >
          <QIcon name="eye" size={19} />
        </button>
      </header>

      <main className="flex w-full flex-1 flex-col gap-3 px-5 py-2">
        <section
          aria-label={t.title}
          className={cn(
            "flex h-[194px] w-full flex-col justify-between rounded-qist-panel bg-linear-128 from-qist-card-from from-3% via-qist-card-via via-48% to-qist-card-to to-87% p-4 text-white transition-opacity",
            frozen && "opacity-60",
          )}
        >
          <div className="flex w-full items-center justify-between">
            <p className="text-[23px] leading-8 font-semibold">{copy.welcome.wordmark}</p>
            <span className="rounded-full bg-qist-card-tag px-2.5 py-1 text-xs leading-[17px] font-medium">
              {t.virtual}
            </span>
          </div>
          <QIcon name="chip" size={28} />
          <p dir="ltr" className="text-[19px] leading-[27px] font-medium whitespace-pre">{`••••  ••••  ••••  ${demoCard.last4}`}</p>
          <div className="flex w-full items-center justify-between text-xs leading-[17px]">
            <p className="font-semibold">{demoCard.holder}</p>
            <p className="font-medium" dir="ltr">
              {demoCard.expiry}
            </p>
          </div>
        </section>

        <section className="flex w-full flex-col gap-[3px] rounded-qist-card border border-qist-line bg-qist-surface p-3">
          <p className="text-[13px] leading-[18px] text-qist-muted">{t.balance}</p>
          <p className="text-[32px] leading-[38px] font-semibold text-qist-ink">{amount(demoCard.balanceDa)}</p>
          <Divider />
          <div className="flex w-full items-center justify-between gap-2">
            <p className="text-[13px] leading-[18px] text-qist-muted">{t.available}</p>
            <p className="text-[15px] leading-[21px] font-semibold whitespace-nowrap text-qist-ink">
              {amount(demoCard.availableDa)}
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
            onClick={() => setFrozen((f) => !f)}
            aria-pressed={frozen}
            className={cn(tile, frozen ? "border-qist-primary bg-qist-primary-soft" : "bg-qist-surface")}
          >
            <QIcon name="snow" size={19} />
            {t.freeze}
          </button>
          <Link href="/client-side/statistiques" className={cn(tile, "bg-qist-surface")}>
            <QIcon name="info" size={19} />
            {t.details}
          </Link>
        </div>

        <section className="flex w-full flex-col gap-1.5 rounded-qist-card border border-qist-line bg-qist-surface p-3">
          <div className="flex w-full items-center justify-between">
            <p className="text-[15px] leading-[21px] text-qist-muted">{t.dueThisMonth}</p>
            <p className="text-[22px] leading-[31px] font-semibold text-qist-ink">{amount(demoCard.dueThisMonthDa)}</p>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={demoCard.installmentsTotal}
            aria-valuenow={demoCard.installmentsPaid}
            aria-label={t.paidCount(demoCard.installmentsPaid, demoCard.installmentsTotal)}
            className="h-1.5 w-full overflow-hidden rounded-full bg-qist-success-soft"
          >
            <div className="h-1.5 rounded-full bg-qist-success" style={{ width: `${progress}%` }} />
          </div>
          <div className="flex w-full items-center justify-between">
            <p className="text-[13px] leading-[18px] text-qist-muted">
              {t.paidCount(demoCard.installmentsPaid, demoCard.installmentsTotal)}
            </p>
            <p className="text-xs leading-[17px] font-semibold text-qist-success">{demoCard.nextDueDate}</p>
          </div>
          <p className="text-xs leading-[17px] font-medium text-qist-muted">
            {t.nextDue(amount(demoCard.nextDueDa))}
          </p>
          <QButtonLink href={`/client-side/recharger?montant=${demoCard.dueThisMonthDa}`} size="compact">
            {t.payNow}
          </QButtonLink>
        </section>

        <div className="flex w-full items-center justify-between">
          <h2 className="text-xl leading-7 font-semibold text-qist-ink">{t.situation}</h2>
          <p className="text-xs leading-[17px] font-medium text-qist-link">{t.thisMonth}</p>
        </div>
        <dl className="flex w-full items-stretch gap-1.5">
          {[
            { value: demoCard.onTimeRate, label: t.onTime },
            { value: String(demoCard.activePlans), label: t.activePlans },
            { value: amount(demoCard.remainingDa), label: t.remaining },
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

      <TabBar active="progress" />
    </Screen>
  );
}
