"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RadioGlyph } from "@/components/client-side/form";
import { OnboardingHeader } from "@/components/client-side/headers";
import { useOnboarding } from "@/components/client-side/onboarding-store";
import { QButton } from "@/components/client-side/q-button";
import { BottomActions, Screen, ScreenBody, ScreenTitle } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { cn } from "@/lib/utils";
import { searchWilayas, type Wilaya } from "@/lib/mock/wilayas";

// Figma: A03b · Rechercher une wilaya (21:6993)
const t = copy.wilaya;

export default function WilayaPage() {
  const router = useRouter();
  const { data, update } = useOnboarding();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Wilaya | null>(data.wilaya ?? "Alger");
  const results = searchWilayas(query);

  function confirm() {
    if (!selected) return;
    update({ wilaya: selected, commune: selected === data.wilaya ? data.commune : "" });
    router.push("/client-side/inscription/identite");
  }

  return (
    <Screen>
      <OnboardingHeader step={2} />
      <ScreenBody className="gap-2 pt-2 pb-3">
        <ScreenTitle title={t.title} subtitle={t.subtitle} />
        <input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchPlaceholder}
          className="w-full rounded-qist-field border border-qist-primary bg-qist-surface p-3 text-[15px] leading-5 font-medium text-qist-ink outline-none placeholder:text-qist-ink"
        />
        <div
          role="radiogroup"
          aria-label={copy.identity.wilaya}
          className="flex max-h-[60dvh] w-full flex-col overflow-y-auto rounded-qist-field border border-qist-line bg-qist-surface p-2.5"
        >
          {results.length === 0 ? (
            <p className="p-[13px] text-sm leading-[18px] text-qist-muted">{t.empty}</p>
          ) : (
            results.map((w) => {
              const isSelected = w === selected;
              return (
                <button
                  key={w}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelected(w)}
                  className={cn(
                    "flex h-11 w-full shrink-0 items-center justify-between rounded-[9px] p-[13px] text-sm leading-[18px] font-medium",
                    isSelected ? "bg-qist-primary-soft" : "bg-qist-surface hover:bg-qist-bg",
                  )}
                >
                  <span className="text-qist-ink">{w}</span>
                  <RadioGlyph selected={isSelected} />
                </button>
              );
            })
          )}
        </div>
      </ScreenBody>
      <BottomActions>
        <QButton onClick={confirm} disabled={!selected}>
          {t.submit}
        </QButton>
      </BottomActions>
    </Screen>
  );
}
