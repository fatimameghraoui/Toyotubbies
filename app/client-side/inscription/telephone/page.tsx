"use client";

import { useRouter } from "next/navigation";
import { OnboardingHeader } from "@/components/client-side/headers";
import { useOnboarding } from "@/components/client-side/onboarding-store";
import { QButton } from "@/components/client-side/q-button";
import { BottomActions, Screen, ScreenBody, ScreenTitle } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { useLoginMode } from "@/lib/client-side/login-mode";

// Figma: A01 · Numéro de téléphone (21:6248)
const t = copy.phone;

/** Algerian mobile numbers: 9 digits after +213, starting with 5, 6 or 7. */
function isValidMobile(digits: string): boolean {
  return /^[567]\d{8}$/.test(digits);
}

function formatMobile(digits: string): string {
  return [digits.slice(0, 3), digits.slice(3, 5), digits.slice(5, 7), digits.slice(7, 9)]
    .filter(Boolean)
    .join(" ");
}

export default function PhonePage() {
  const router = useRouter();
  const { data, update } = useOnboarding();
  const login = useLoginMode();
  const valid = isValidMobile(data.phoneDigits);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // No SMS verification step: the number goes straight to the next screen.
    if (valid) router.push(login ? "/client-side/carte" : "/client-side/inscription/identite");
  }

  return (
    <Screen>
      <OnboardingHeader step={login ? undefined : 1} label={login ? copy.common.login : undefined} />
      <form onSubmit={onSubmit} className="flex flex-1 flex-col">
        <ScreenBody className="gap-3.5 pt-2 pb-3">
          <ScreenTitle title={t.title} subtitle={t.subtitle} />
          <div className="flex w-full flex-col gap-[5px]">
            <label htmlFor="phone" className="text-xs leading-4 font-medium text-qist-muted">
              {t.label}
            </label>
            <div className="flex h-[52px] w-full items-center gap-3 rounded-qist-field border border-qist-line bg-qist-surface p-3 focus-within:border-qist-primary">
              <span dir="ltr" className="text-sm leading-[18px] font-semibold whitespace-pre text-qist-link">
                {t.prefix}
              </span>
              <input
                id="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                dir="ltr"
                placeholder={t.placeholder}
                value={formatMobile(data.phoneDigits)}
                onChange={(e) =>
                  update({ phoneDigits: e.target.value.replace(/\D/g, "").replace(/^0/, "").slice(0, 9) })
                }
                className="min-w-0 flex-1 bg-transparent text-[15px] leading-5 text-qist-ink outline-none placeholder:text-qist-muted"
              />
            </div>
          </div>
        </ScreenBody>
        <BottomActions>
          <QButton type="submit" disabled={!valid}>
            {t.submit}
          </QButton>
        </BottomActions>
      </form>
    </Screen>
  );
}
