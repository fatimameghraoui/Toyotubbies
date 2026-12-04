"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { copy } from "@/lib/client-side/copy";
import { cn } from "@/lib/utils";
import { QIcon } from "./icon";

const TOTAL_STEPS = 6;

/** Onboarding header: back button, "Étape x sur 6", "Quitter", and the progress bar (one segment per step). */
export function OnboardingHeader({ step, label }: { step?: number; label?: string }) {
  const router = useRouter();
  return (
    <header className="flex w-full flex-col gap-3 px-5 pt-2 pb-3">
      <div className="flex w-full items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label={copy.common.back}
            className="flex items-center justify-center rounded-full bg-qist-surface p-[7px] focus-visible:ring-3 focus-visible:ring-qist-primary-ring"
          >
            <QIcon name="back-small" size={18} className="rtl:-scale-x-100" />
          </button>
          <p className="text-[13px] leading-[17px] font-medium text-qist-muted">
            {step ? copy.common.step(step, TOTAL_STEPS) : label}
          </p>
        </div>
        <Link href="/client-side" className="text-[13px] leading-[17px] font-semibold text-qist-link">
          {copy.common.quit}
        </Link>
      </div>
      {step ? (
        <div
          className="flex w-full gap-1"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={TOTAL_STEPS}
          aria-valuenow={step}
          aria-label={copy.common.step(step, TOTAL_STEPS)}
        >
          {Array.from({ length: TOTAL_STEPS }, (_, i) => (
            <div
              key={i}
              className={cn("h-1 flex-1 rounded-[2px]", i < step ? "bg-qist-primary" : "bg-qist-line")}
            />
          ))}
        </div>
      ) : null}
    </header>
  );
}

/** App page header: round back button + title, optional action on the end side. */
export function PageHeader({
  title,
  backHref,
  action,
}: {
  title: string;
  backHref?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="flex h-[52px] w-full shrink-0 items-center justify-between px-5">
      <div className="flex items-center gap-2">
        {backHref ? (
          <Link
            href={backHref}
            aria-label={copy.common.back}
            className="flex items-center justify-center rounded-full bg-qist-surface p-2.5 focus-visible:ring-3 focus-visible:ring-qist-primary-ring"
          >
            <QIcon name="back" size={20} className="rtl:-scale-x-100" />
          </Link>
        ) : null}
        <h1 className="text-[21px] leading-[27px] font-semibold whitespace-nowrap text-qist-ink">{title}</h1>
      </div>
      {action}
    </header>
  );
}
