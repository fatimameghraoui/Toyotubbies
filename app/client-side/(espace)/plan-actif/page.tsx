"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useDemo } from "@/components/client-side/demo-store";
import { QIcon } from "@/components/client-side/icon";
import { QButtonLink, TextLink } from "@/components/client-side/q-button";
import { ScheduleList } from "@/components/client-side/schedule-list";
import { BottomActions, Screen } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { formatDa } from "@/lib/client-side/format";

// Figma: "client side after scanning the qr code" (21:7239) — confirmation after the scan + consent.
const t = copy.planActive;

export default function PlanActivePage() {
  return (
    <Suspense fallback={null}>
      <PlanActive />
    </Suspense>
  );
}

/** ?plan=<id> (set after the down payment); defaults to the most recent plan. */
function PlanActive() {
  const planId = useSearchParams().get("plan");
  const { plans, status } = useDemo();
  const plan = planId ? plans.find((p) => p.id === planId) : plans[0];

  if (!plan) {
    return (
      <Screen>
        <main className="flex w-full flex-1 flex-col items-center justify-center gap-4 px-5 text-center" aria-busy={status === "loading"}>
          {status === "loading" ? null : (
            <QButtonLink href="/client-side/plans" variant="outline" size="sm">
              {copy.pay.backToPlans}
            </QButtonLink>
          )}
        </main>
      </Screen>
    );
  }

  return (
    <Screen>
      <main className="flex w-full flex-col gap-4 px-5 pb-3">
        <header className="flex w-full flex-col items-center gap-2 text-center">
          <div className="flex size-[68px] items-center justify-center rounded-full bg-qist-primary">
            <QIcon name="check-white" size={32} />
          </div>
          <h1 className="text-2xl leading-8 font-semibold text-qist-ink">{t.title}</h1>
          <p className="text-[13px] leading-[17px] text-qist-muted">{t.subtitle(plan.id, plan.months)}</p>
        </header>

        <section className="flex w-full flex-col gap-2.5 rounded-qist-card border border-qist-line bg-qist-surface p-4">
          <h2 className="text-xl leading-[27px] font-semibold text-qist-ink">{t.scheduleTitle}</h2>
          <ScheduleList plan={plan} />
          <div className="flex w-full items-center gap-2 text-sm leading-[19px]">
            <p className="flex-1 text-qist-muted">{t.total}</p>
            <p className="font-medium whitespace-nowrap text-qist-ink">{formatDa(plan.totalDa)}</p>
          </div>
        </section>

        <div className="flex w-full items-center gap-2.5 rounded-qist-field bg-qist-primary-soft p-3">
          <QIcon name="bell" size={19} />
          <p className="flex-1 text-[13px] leading-[17px] text-qist-ink">{t.notice}</p>
        </div>
      </main>

      <BottomActions className="static items-center">
        <QButtonLink href="/client-side/plans" size="lg">
          {t.viewPlan}
        </QButtonLink>
        <TextLink href="/client-side/carte" className="text-sm leading-[19px]">
          {t.home}
        </TextLink>
      </BottomActions>
    </Screen>
  );
}
