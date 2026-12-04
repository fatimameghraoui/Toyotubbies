"use client";

import { OnboardingHeader } from "@/components/client-side/headers";
import { useOnboarding } from "@/components/client-side/onboarding-store";
import { QButtonLink } from "@/components/client-side/q-button";
import { BottomActions, Screen, ScreenBody, ScreenTitle } from "@/components/client-side/screen";
import { StatusResult } from "@/components/client-side/status-result";
import { copy } from "@/lib/client-side/copy";
import { BRACKET_INCOME_DA, LEVEL_1_CAP_DA, checkEligibility } from "@/lib/client-side/eligibility";
import { formatDa } from "@/lib/client-side/format";

// Figma: A09 · Éligibilité acceptée (21:6683)
const t = copy.approved;

export default function EligiblePage() {
  const { data } = useOnboarding();
  const result = checkEligibility(BRACKET_INCOME_DA[data.incomeBracket], data.ongoingMonthlyDa);
  const cap = result.eligible ? result.capDa : LEVEL_1_CAP_DA;

  return (
    <Screen>
      <OnboardingHeader label={copy.common.verification} />
      <ScreenBody className="gap-3.5 pt-2 pb-3">
        <ScreenTitle title={t.title} subtitle={t.subtitle} />
        <StatusResult tone="approved" amount={formatDa(cap)} badge={t.badge} body={t.body} />
      </ScreenBody>
      <BottomActions>
        <QButtonLink href="/client-side/plan-actif">{t.submit}</QButtonLink>
      </BottomActions>
    </Screen>
  );
}
