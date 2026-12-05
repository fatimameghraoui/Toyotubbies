"use client";

import { useEffect, useRef, useState } from "react";
import { useDemo } from "@/components/client-side/demo-store";
import { TextLink } from "@/components/client-side/q-button";
import { useRouter } from "next/navigation";
import { OnboardingHeader } from "@/components/client-side/headers";
import { useOnboarding } from "@/components/client-side/onboarding-store";
import { Screen, ScreenBody, ScreenTitle } from "@/components/client-side/screen";
import { StatusResult } from "@/components/client-side/status-result";
import { copy } from "@/lib/client-side/copy";
import { BRACKET_INCOME_DA, checkEligibility } from "@/lib/client-side/eligibility";

// Figma: A08 · Vérification en cours (21:6649)
// Demo: the 30 % rule runs after a short simulated delay, then shows A09 (accepted) or A10 (refused,
// human review). No "continue" button: it skipped the decision, so the screen moves on by itself.
const t = copy.pending;
const SIMULATED_REVIEW_MS = 2500;

export default function PendingPage() {
  const router = useRouter();
  const { data } = useOnboarding();
  const { signup } = useDemo();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  // Eligible -> the account is created now (empty: 0 DA, no plan), so the app shows this client's own
  // numbers. Refused -> nothing is stored.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const result = checkEligibility(BRACKET_INCOME_DA[data.incomeBracket], data.ongoingMonthlyDa);
    const id = setTimeout(async () => {
      if (!result.eligible) return router.replace("/client-side/inscription/refus");
      const r = await signup({ firstName: data.firstName, lastName: data.lastName, phoneDigits: data.phoneDigits, wilaya: data.wilaya ?? "" });
      if (r.ok) router.replace("/client-side/inscription/eligible");
      else setError(r.message);
    }, SIMULATED_REVIEW_MS);
    return () => clearTimeout(id);
  }, [data, router, signup]);

  if (error) {
    return (
      <Screen>
        <OnboardingHeader label={copy.common.verification} />
        <ScreenBody className="gap-3.5 pt-2 pb-3">
          <ScreenTitle title={t.createFailed} subtitle={error} />
          <TextLink href="/client-side/inscription/telephone" className="text-sm">
            {t.back}
          </TextLink>
        </ScreenBody>
      </Screen>
    );
  }

  return (
    <Screen>
      <OnboardingHeader label={copy.common.verification} />
      <ScreenBody className="gap-3.5 pt-2 pb-3">
        <ScreenTitle title={t.title} subtitle={t.subtitle} />
        <StatusResult tone="pending" badge={t.badge} body={t.body} />
      </ScreenBody>
    </Screen>
  );
}
