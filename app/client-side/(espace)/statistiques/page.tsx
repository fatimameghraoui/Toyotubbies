"use client";

import { useState } from "react";
import { useDemo } from "@/components/client-side/demo-store";
import { Chip } from "@/components/client-side/form";
import { PageHeader } from "@/components/client-side/headers";
import { QIcon } from "@/components/client-side/icon";
import { Card, Divider, Screen, ScreenBody } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { formatDa } from "@/lib/client-side/format";
import { daysBetween, formatMonth, formatShortDate, paymentHabits, remainingDa, repaidDa, totalFinancedDa } from "@/lib/client-side/ledger";
import { cn } from "@/lib/utils";
import { todayIso, type Transaction, type TransactionType } from "@/lib/mock/client-side";

// Figma: 07 · Statistiques (21:5990) — "Progrès" tab. Repayment and habits cover all plans;
// the period chips filter the transaction history.
const t = copy.stats;
type Period = (typeof t.periods)[number];
const PERIOD_DAYS: Record<Period, number> = { "1M": 31, "3M": 92, "6M": 183, "1A": 366, Tout: Infinity };

function signedDa(amountDa: number): string {
  return `${amountDa < 0 ? "−" : "+"}${formatDa(Math.abs(amountDa))}`;
}

function groupByMonth(items: Transaction[]): [string, Transaction[]][] {
  const groups = new Map<string, Transaction[]>();
  for (const tx of items) {
    const key = tx.date.slice(0, 7);
    groups.set(key, [...(groups.get(key) ?? []), tx]);
  }
  return [...groups.entries()].map(([key, list]) => [formatMonth(`${key}-01`), list]);
}
type Filter = "all" | TransactionType;
const FILTERS: Filter[] = ["all", "purchase", "installment", "topup", "refund"];

const TX_STYLE: Record<TransactionType, { icon: string; bg: string; amount: string }> = {
  purchase: { icon: "bag-red", bg: "bg-qist-primary-soft", amount: "text-qist-link" },
  installment: { icon: "clock-green", bg: "bg-qist-success-soft", amount: "text-qist-success" },
  topup: { icon: "plus-green", bg: "bg-qist-success-soft", amount: "text-qist-success" },
  refund: { icon: "plus-green", bg: "bg-qist-success-soft", amount: "text-qist-success" },
};

export default function StatsPage() {
  const { plans, transactions: allTransactions } = useDemo();
  const [period, setPeriod] = useState<Period>("3M");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const total = totalFinancedDa(plans);
  const repaid = repaidDa(plans);
  const remaining = remainingDa(plans);
  const habits = paymentHabits(plans);

  const q = query.trim().toLowerCase();
  const transactions = allTransactions
    .filter((tx) => daysBetween(tx.date, todayIso()) < PERIOD_DAYS[period])
    .filter((tx) => filter === "all" || tx.type === filter)
    .filter((tx) => !q || `${tx.title} ${tx.detail}`.toLowerCase().includes(q))
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <Screen>
      <PageHeader title={t.title} />
      <ScreenBody className="gap-3.5 pt-3 pb-4">
        <div role="group" aria-label={t.title} className="flex w-full gap-[5px]">
          {t.periods.map((p) => (
            <Chip key={p} size="sm" label={p} selected={period === p} onClick={() => setPeriod(p)} />
          ))}
        </div>

        <Card className="gap-3">
          <h2 className="text-[17px] leading-[22px] font-semibold text-qist-ink">{t.repayment}</h2>
          <p className="text-sm leading-[18px] font-semibold text-qist-ink">
            {t.remainingOf(formatDa(remaining), formatDa(total))}
          </p>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={repaid}
            aria-label={t.repaid(formatDa(repaid))}
            className="h-[18px] w-full overflow-hidden rounded-full bg-qist-line"
          >
            <div className="h-[18px] rounded-full bg-qist-success" style={{ width: `${total ? (repaid / total) * 100 : 0}%` }} />
          </div>
          <p className="text-xs leading-4 text-qist-muted">{t.repaid(formatDa(repaid))}</p>
        </Card>

        <Card className="gap-3">
          <h2 className="text-[17px] leading-[22px] font-semibold text-qist-ink">{t.habits}</h2>
          <dl className="flex w-full flex-col gap-3 text-[13px] leading-[17px]">
            {[
              { label: t.onTime, value: `${habits.onTimeRate} %` },
              { label: t.late, value: String(habits.lateCount) },
              { label: t.averageDelay, value: t.days(habits.averageDelayDays) },
              { label: t.totalRepaid, value: formatDa(repaid) },
            ].map((row) => (
              <div key={row.label} className="flex w-full items-center justify-between">
                <dt className="text-qist-muted">{row.label}</dt>
                <dd className="font-semibold text-qist-ink">{row.value}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <h2 className="text-xl leading-[26px] font-semibold text-qist-ink">{t.transactions}</h2>
        <label className="flex h-[42px] w-full items-center gap-[7px] rounded-qist-field border border-qist-line bg-qist-surface p-2.5 focus-within:border-qist-primary">
          <QIcon name="search" size={17} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            className="min-w-0 flex-1 bg-transparent text-[13px] leading-[17px] text-qist-ink outline-none placeholder:text-qist-muted"
          />
        </label>
        <div className="-mx-5 flex gap-[5px] overflow-x-auto px-5 [scrollbar-width:none]">
          {FILTERS.map((f) => (
            <Chip key={f} size="sm" label={t.filters[f]} selected={filter === f} onClick={() => setFilter(f)} />
          ))}
        </div>

        {transactions.length === 0 ? (
          <p className="w-full py-6 text-center text-[13px] text-qist-muted">{t.empty}</p>
        ) : (
          groupByMonth(transactions).map(([month, list]) => (
            <section key={month} className="flex w-full flex-col gap-3.5">
              <h3 className="text-xs leading-4 font-semibold text-qist-muted">{month}</h3>
              <Card as="ul" className="gap-3">
                {list.map((tx, i) => {
                  const style = TX_STYLE[tx.type];
                  return (
                    <li key={tx.id} className="flex flex-col gap-3">
                      {i > 0 ? <Divider /> : null}
                      <div className="flex w-full items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className={cn("flex shrink-0 items-center justify-center rounded-full p-2.5", style.bg)}>
                            <QIcon name={style.icon} size={20} />
                          </span>
                          <div className="flex min-w-0 flex-col gap-0.5">
                            <p className="text-[13px] leading-[17px] font-semibold text-qist-ink">{tx.title}</p>
                            <p className="text-[11px] leading-[15px] text-qist-muted">
                              {formatShortDate(tx.date)} · {tx.detail}
                            </p>
                          </div>
                        </div>
                        <p className={cn("text-[13px] leading-[17px] font-semibold whitespace-nowrap", style.amount)}>
                          {signedDa(tx.amountDa)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </Card>
            </section>
          ))
        )}
        <p className="w-full text-center text-xs leading-4 text-qist-muted">{t.endOfHistory}</p>
      </ScreenBody>
    </Screen>
  );
}
