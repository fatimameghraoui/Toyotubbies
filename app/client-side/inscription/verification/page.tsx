"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { OnboardingHeader } from "@/components/client-side/headers";
import { useOnboarding } from "@/components/client-side/onboarding-store";
import { QButtonLink } from "@/components/client-side/q-button";
import { BottomActions, Screen, ScreenBody, ScreenTitle } from "@/components/client-side/screen";
import { StatusResult } from "@/components/client-side/status-result";
import { copy } from "@/lib/client-side/copy";
import { BRACKET_INCOME_DA, checkEligibility } from "@/lib/client-side/eligibility";

// Figma: A08 · Vérification en cours (21:6649)
// Demo: the 30 % rule runs after a short simulated delay, then shows A09 (accepted) or A10 (refused, human review).
const t = copy.pending;
const SIMULATED_REVIEW_MS = 2500;

export default function PendingPage() {
  const router = useRouter();
  const { data } = useOnboarding();

  useEffect(() => {
    const result = checkEligibility(BRACKET_INCOME_DA[data.incomeBracket], data.ongoingMonthlyDa);
    const id = setTimeout(() => {
      router.replace(result.eligible ? "/client-side/inscription/eligible" : "/client-side/inscription/refus");
    }, SIMULATED_REVIEW_MS);
    return () => clearTimeout(id);
  }, [data.incomeBracket, data.ongoingMonthlyDa, router]);

  return (
    <Screen>
      <OnboardingHeader label={copy.common.verification} />
      <ScreenBody className="gap-3.5 pt-2 pb-3">
        <ScreenTitle title={t.title} subtitle={t.subtitle} />
        <StatusResult tone="pending" badge={t.badge} body={t.body} />
      </ScreenBody>
      <BottomActions>
        <QButtonLink href="/client-side/carte">{t.submit}</QButtonLink>
      </BottomActions>
    </Screen>
  );
}
