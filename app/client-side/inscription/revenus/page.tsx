"use client";

import { useRouter } from "next/navigation";
import { Chip, OptionRow } from "@/components/client-side/form";
import { cn } from "@/lib/utils";
import { OnboardingHeader } from "@/components/client-side/headers";
import { useOnboarding, type JobSituation } from "@/components/client-side/onboarding-store";
import { QButton } from "@/components/client-side/q-button";
import { BottomActions, Screen, ScreenBody, ScreenTitle } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import type { IncomeBracket } from "@/lib/client-side/eligibility";
import { formatDa } from "@/lib/client-side/format";

// Figma: A06 · Revenus mensuels (21:6505)
const t = copy.income;
const SITUATIONS: JobSituation[] = ["salarie", "independant", "etudiant", "retraite", "autre"];
const BRACKETS: IncomeBracket[] = ["lt30", "30to60", "60to100", "100to150", "gt150"];

export default function IncomePage() {
  const router = useRouter();
  const { data, update } = useOnboarding();

  return (
    <Screen>
      <OnboardingHeader step={5} />
      <ScreenBody className="gap-2 pt-2 pb-3">
        <ScreenTitle title={t.title} subtitle={t.subtitle} />

        <p id="situation-label" className="text-[13px] leading-[17px] font-semibold text-qist-ink">
          {t.situationLabel}
        </p>
        {/* Figma lays the chips out as two fixed rows (3 + 2), 6px apart and 8px between rows. */}
        <div role="group" aria-labelledby="situation-label" className="flex w-full flex-col gap-2">
          {[SITUATIONS.slice(0, 3), SITUATIONS.slice(3)].map((row) => (
            <div key={row[0]} className="flex flex-wrap gap-1.5">
              {row.map((s) => (
                <Chip
                  key={s}
                  label={t.situations[s]}
                  selected={data.situation === s}
                  onClick={() => update({ situation: s })}
                />
              ))}
            </div>
          ))}
        </div>

        <fieldset className="flex w-full flex-col gap-2">
          <legend className="mb-2 text-[13px] leading-[17px] font-semibold text-qist-ink">{t.incomeLabel}</legend>
          {BRACKETS.map((b) => (
            <OptionRow
              key={b}
              name="incomeBracket"
              value={b}
              label={t.brackets[b]}
              selected={data.incomeBracket === b}
              onSelect={() => update({ incomeBracket: b })}
            />
          ))}
        </fieldset>

        <label className="flex w-full cursor-pointer flex-col gap-1 rounded-qist-field bg-qist-primary-soft p-2.5 has-focus-visible:ring-3 has-focus-visible:ring-qist-primary-ring">
          <span className="text-[13px] leading-[17px] font-medium whitespace-pre-wrap text-qist-ink">
            <input
              type="checkbox"
              checked={data.incomeProof}
              onChange={(e) => update({ incomeProof: e.target.checked })}
              className="sr-only"
            />
            {/* Figma "□": 10px square, 1.5px muted stroke, 8px before the label. */}
            <span
              aria-hidden
              className={cn(
                "ms-px me-2 inline-block size-2.5 border-[1.5px] border-qist-muted align-[0.5px]",
                data.incomeProof && "bg-qist-muted",
              )}
            />
            {t.proof}
          </span>
          <span className="text-xs leading-4 text-qist-muted">{t.proofDemo}</span>
        </label>

        <label className="flex w-full flex-col gap-1 rounded-qist-field bg-qist-surface px-3 py-2.5 text-xs text-qist-ink">
          <span>{t.ongoingTitle}</span>
          <span className="flex items-center gap-2">
            <input
              type="text"
              inputMode="numeric"
              value={data.ongoingMonthlyDa ? String(data.ongoingMonthlyDa) : ""}
              placeholder="0"
              onChange={(e) => update({ ongoingMonthlyDa: Math.min(1_000_000, Number(e.target.value.replace(/D/g, "") || 0)) })}
              className="w-28 rounded-qist-field border border-qist-line px-2 py-1.5 text-[13px] font-semibold tabular-nums outline-none focus:border-qist-primary"
            />
            <span className="text-qist-muted">{t.ongoingValue(formatDa(data.ongoingMonthlyDa))}</span>
          </span>
        </label>
      </ScreenBody>
      <BottomActions>
        <QButton onClick={() => router.push("/client-side/inscription/recapitulatif")}>
          {copy.common.continue}
        </QButton>
      </BottomActions>
    </Screen>
  );
}
