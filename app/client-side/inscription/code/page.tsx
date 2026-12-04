"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { OnboardingHeader } from "@/components/client-side/headers";
import { useOnboarding } from "@/components/client-side/onboarding-store";
import { QButton } from "@/components/client-side/q-button";
import { BottomActions, Screen, ScreenBody, ScreenTitle } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { formatCountdown, maskPhone } from "@/lib/client-side/format";
import { cn } from "@/lib/utils";
import { DEMO_OTP } from "@/lib/mock/client-side";

// Figma: A02 · Code de vérification (21:6288) and A02b · Code incorrect (21:7043).
// SMS is simulated (spec F-01): the demo code is DEMO_OTP.
const t = copy.otp;
const LENGTH = 6;
const RESEND_SECONDS = 42;

export default function OtpPage() {
  const router = useRouter();
  const { data } = useOnboarding();
  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(""));
  const [error, setError] = useState(false);
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (seconds <= 0) return;
    const id = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [seconds]);

  const code = digits.join("");
  const complete = code.length === LENGTH;
  const activeIndex = Math.min(digits.findIndex((d) => d === ""), LENGTH - 1);

  function setDigit(index: number, raw: string) {
    const clean = raw.replace(/\D/g, "");
    setError(false);
    if (clean.length > 1) {
      // Paste of the full code.
      const next = clean.slice(0, LENGTH).split("");
      setDigits(Array.from({ length: LENGTH }, (_, i) => next[i] ?? ""));
      inputs.current[Math.min(next.length, LENGTH - 1)]?.focus();
      return;
    }
    setDigits((prev) => prev.map((d, i) => (i === index ? clean : d)));
    if (clean && index < LENGTH - 1) inputs.current[index + 1]?.focus();
  }

  function onKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!complete) return;
    if (code === DEMO_OTP) {
      router.push("/client-side/inscription/identite");
    } else {
      setError(true);
    }
  }

  function resend() {
    setDigits(Array(LENGTH).fill(""));
    setError(false);
    setSeconds(RESEND_SECONDS);
    inputs.current[0]?.focus();
  }

  return (
    <Screen>
      <OnboardingHeader step={2} />
      <form onSubmit={onSubmit} className="flex flex-1 flex-col">
        <ScreenBody className="gap-3.5 pt-2 pb-3">
          <ScreenTitle title={t.title} subtitle={t.subtitle(maskPhone(data.phoneDigits))} />
          <div className="flex w-full gap-2" dir="ltr">
            {digits.map((d, i) => {
              const focused = !error && i === activeIndex && !complete;
              return (
                <input
                  key={i}
                  ref={(el) => {
                    inputs.current[i] = el;
                  }}
                  value={d}
                  onChange={(e) => setDigit(i, e.target.value)}
                  onKeyDown={(e) => onKeyDown(i, e)}
                  inputMode="numeric"
                  autoComplete={i === 0 ? "one-time-code" : "off"}
                  maxLength={LENGTH}
                  aria-label={t.digitLabel(i + 1)}
                  aria-invalid={error || undefined}
                  placeholder="–"
                  className={cn(
                    "h-14 w-full min-w-0 flex-1 rounded-qist-field border text-center text-[21px] leading-[27px] font-semibold outline-none placeholder:text-qist-muted",
                    error
                      ? "border-qist-danger bg-qist-danger-soft text-qist-danger"
                      : focused
                        ? "border-qist-primary bg-qist-primary-soft text-qist-link placeholder:text-transparent"
                        : "border-qist-line bg-qist-surface text-qist-link focus:border-qist-primary focus:bg-qist-primary-soft",
                  )}
                />
              );
            })}
          </div>
          {error ? (
            <p role="alert" className="w-full text-[13px] leading-[17px] font-medium text-qist-danger">
              {t.error}
            </p>
          ) : null}
          {seconds > 0 ? (
            <p className="text-sm leading-[18px] font-medium text-qist-muted">
              {t.resendIn(formatCountdown(seconds))}
            </p>
          ) : (
            <button
              type="button"
              onClick={resend}
              className="text-start text-sm leading-[18px] font-semibold text-qist-link"
            >
              {t.resend}
            </button>
          )}
          <Link
            href="/client-side/inscription/telephone"
            className="text-sm leading-[18px] font-semibold text-qist-link"
          >
            {t.changeNumber}
          </Link>
        </ScreenBody>
        <BottomActions>
          <QButton type="submit" disabled={!complete || error}>
            {t.submit}
          </QButton>
        </BottomActions>
      </form>
    </Screen>
  );
}
