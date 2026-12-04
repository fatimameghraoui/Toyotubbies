"use client";

import { useDemo } from "@/components/client-side/demo-store";
import { PageHeader } from "@/components/client-side/headers";
import { QButtonLink } from "@/components/client-side/q-button";
import { ScheduleList } from "@/components/client-side/schedule-list";
import { Screen, ScreenBody } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { formatDa } from "@/lib/client-side/format";
import { formatShortDate, overdue, remainingDa, unpaid } from "@/lib/client-side/ledger";
import { cn } from "@/lib/utils";
import { todayIso, type Plan } from "@/lib/mock/client-side";

// "Mes plans" tab (no Figma frame): one card per plan, built from the existing card and schedule styles.
const t = copy.plans;

function PlanCard({ plan }: { plan: Plan }) {
  const late = overdue([plan])[0];
  const left = unpaid(plan);
  const next = left.find((i) => i.dueDate >= todayIso());
  const paidCount = plan.installments.length - left.length;
  const done = left.length === 0;

  return (
    <article
      className={cn(
        "flex w-full flex-col gap-3 rounded-qist-card border bg-qist-surface p-3.5",
        late ? "border-qist-danger" : "border-qist-line",
      )}
    >
      <div className="flex w-full items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-[17px] leading-[22px] font-semibold text-qist-ink">{plan.merchant}</h2>
          <p className="text-xs leading-4 text-qist-muted">
            {plan.product} · {plan.id} · {formatDa(plan.totalDa)}
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-[9px] py-1.5 text-[11px] leading-[15px] font-semibold",
            late ? "bg-qist-danger text-white" : "bg-qist-success-soft text-qist-success",
          )}
        >
          {late ? t.statusLate(late.daysLate) : done ? t.statusDone : t.statusOk}
        </span>
      </div>

      <div className="flex w-full items-center justify-between text-[13px] leading-[17px]">
        <p className="font-semibold text-qist-ink">{t.remaining(formatDa(remainingDa([plan])))}</p>
        <p className="text-qist-muted">{t.progress(paidCount, plan.installments.length)}</p>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={plan.installments.length}
        aria-valuenow={paidCount}
        aria-label={t.progress(paidCount, plan.installments.length)}
        className="h-1.5 w-full overflow-hidden rounded-full bg-qist-line"
      >
        <div
          className="h-1.5 rounded-full bg-qist-success"
          style={{ width: `${(paidCount / plan.installments.length) * 100}%` }}
        />
      </div>
      {next && !late ? (
        <p className="text-xs leading-4 text-qist-muted">{t.next(formatDa(next.amountDa), formatShortDate(next.dueDate))}</p>
      ) : null}

      {late ? (
        <QButtonLink href={`/client-side/payer?echeance=${late.installment.id}`} size="compact">
          {t.settle}
        </QButtonLink>
      ) : null}

      <details className="group w-full">
        <summary className="cursor-pointer list-none text-[13px] leading-[17px] font-semibold text-qist-link marker:hidden">
          {t.schedule} <span className="inline-block transition-transform group-open:rotate-180">⌄</span>
        </summary>
        <div className="pt-3">
          <ScheduleList plan={plan} />
        </div>
      </details>
    </article>
  );
}

export default function PlansPage() {
  const { plans } = useDemo();
  // Late plans first, then the most recent.
  const sorted = [...plans].sort((a, b) => Number(overdue([b]).length > 0) - Number(overdue([a]).length > 0));

  return (
    <Screen>
      <PageHeader title={t.title} />
      <ScreenBody className="gap-3.5 pt-3 pb-4">
        {sorted.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <p className="text-sm leading-[19px] text-qist-muted">{t.empty}</p>
            <QButtonLink href="/client-side/scanner" size="sm">
              {t.scan}
            </QButtonLink>
          </div>
        ) : (
          sorted.map((plan) => <PlanCard key={plan.id} plan={plan} />)
        )}
      </ScreenBody>
    </Screen>
  );
}
