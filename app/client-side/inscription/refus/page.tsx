"use client";

import { useState } from "react";
import { OnboardingHeader } from "@/components/client-side/headers";
import { QButton, TextLink } from "@/components/client-side/q-button";
import { BottomActions, Screen, ScreenBody, ScreenTitle } from "@/components/client-side/screen";
import { StatusResult } from "@/components/client-side/status-result";
import { copy } from "@/lib/client-side/copy";

// Figma: A10 · Refus motivé et revue humaine (21:6723)
// A refusal is never final: a person from the Qist team can review it (spec §6.4).
const t = copy.refused;

export default function RefusedPage() {
  const [requested, setRequested] = useState(false);

  return (
    <Screen>
      <OnboardingHeader label={copy.common.verification} />
      <ScreenBody className="gap-3.5 pt-2 pb-3">
        <ScreenTitle title={t.title} subtitle={t.subtitle} />
        <StatusResult tone="review" badge={t.badge} body={t.body} />
      </ScreenBody>
      <BottomActions className="items-center">
        <QButton onClick={() => setRequested(true)} disabled={requested} aria-live="polite">
          {requested ? t.reviewRequested : t.requestReview}
        </QButton>
        <TextLink href="/client-side/inscription/revenus" className="w-full text-center text-[13px] leading-[17px]">
          {t.completeProof}
        </TextLink>
      </BottomActions>
    </Screen>
  );
}
