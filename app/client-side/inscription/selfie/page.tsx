"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { OnboardingHeader } from "@/components/client-side/headers";
import { QIcon } from "@/components/client-side/icon";
import { useOnboarding } from "@/components/client-side/onboarding-store";
import { QButton } from "@/components/client-side/q-button";
import { BottomActions, Screen, ScreenBody, ScreenTitle } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { cn } from "@/lib/utils";

// Figma: A05 · Vérification par selfie (21:6465)
// Face matching is simulated in the prototype: no camera access, no biometric data.
const t = copy.selfie;
const SIMULATED_CHECK_MS = 1500;

export default function SelfiePage() {
  const router = useRouter();
  const { update } = useOnboarding();
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!checking) return;
    const id = setTimeout(() => {
      update({ selfieVerified: true });
      router.push("/client-side/inscription/revenus");
    }, SIMULATED_CHECK_MS);
    return () => clearTimeout(id);
  }, [checking, router, update]);

  return (
    <Screen>
      <OnboardingHeader step={4} />
      <ScreenBody className="gap-3.5 pt-2 pb-3">
        <ScreenTitle title={t.title} subtitle={t.subtitle} />
        <div className="flex w-full flex-col items-center justify-center gap-3.5">
          <div
            className={cn(
              "flex aspect-square w-full max-w-[280px] items-center justify-center rounded-full border-4 border-qist-primary-ring bg-qist-primary-soft",
              checking && "animate-pulse",
            )}
          >
            <QIcon name="face-guide" size={96} />
          </div>
          <p aria-live="polite" className="text-base leading-[21px] font-semibold text-qist-ink">
            {checking ? t.checking : t.hint}
          </p>
        </div>
      </ScreenBody>
      <BottomActions>
        <QButton onClick={() => setChecking(true)} disabled={checking}>
          {t.submit}
        </QButton>
      </BottomActions>
    </Screen>
  );
}
