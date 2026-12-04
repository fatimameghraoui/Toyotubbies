"use client";

import { useState } from "react";
import { PageHeader } from "@/components/client-side/headers";
import { QButton, QButtonLink } from "@/components/client-side/q-button";
import { BottomActions, Card, Screen, ScreenBody } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { formatDa } from "@/lib/client-side/format";
import { demoLate } from "@/lib/mock/client-side";

// Figma: C15 · Retard et gel temporaire (21:6758)
// Freeze is automatic; any exclusion needs a written warning and a human review (spec §7).
const t = copy.late;

export default function LatePage() {
  const [reviewRequested, setReviewRequested] = useState(false);
  const [contestSent, setContestSent] = useState(false);

  return (
    <Screen>
      <PageHeader title={t.title} backHref="/client-side/carte" />
      <ScreenBody className="gap-3.5 pt-3 pb-4">
        <h2 className="w-full text-[26px] leading-[34px] font-semibold text-qist-ink">{t.heading}</h2>

        <section className="flex w-full flex-col items-start gap-3 rounded-qist-card bg-qist-danger-soft p-3.5">
          <p className="rounded-full bg-qist-danger px-[9px] py-1.5 text-[11px] leading-[15px] font-semibold text-white">
            {demoLate.dueLabel}
          </p>
          <p className="text-[32px] leading-[41px] font-semibold text-qist-danger">{formatDa(demoLate.amountDa)}</p>
          <p className="text-[13px] leading-[17px] text-qist-ink">{demoLate.product}</p>
        </section>

        <Card className="gap-3">
          <h3 className="text-[17px] leading-[22px] font-semibold text-qist-ink">{t.pauseTitle}</h3>
          <div className="text-sm leading-[18px] text-qist-ink">
            <p>{t.pauseBullet1}</p>
            <p>{t.pauseBullet2}</p>
          </div>
          <p className="text-[13px] leading-[17px] text-qist-muted">{t.pauseNote}</p>
        </Card>

        <QButton
          variant="outline"
          size="sm"
          onClick={() => setReviewRequested(true)}
          disabled={reviewRequested}
          aria-live="polite"
        >
          {reviewRequested ? t.reviewRequested : t.requestReview}
        </QButton>
        <button
          type="button"
          onClick={() => setContestSent(true)}
          className="w-full text-start text-[13px] leading-[17px] font-semibold text-qist-link"
        >
          {t.contest}
        </button>
        {contestSent ? (
          <p role="status" className="w-full text-[13px] leading-[17px] text-qist-muted">
            {t.contestSent}
          </p>
        ) : null}
      </ScreenBody>
      <BottomActions className="pb-4">
        <QButtonLink href={`/client-side/recharger?montant=${demoLate.amountDa}`} size="sm">
          {t.settle(formatDa(demoLate.amountDa))}
        </QButtonLink>
      </BottomActions>
    </Screen>
  );
}
