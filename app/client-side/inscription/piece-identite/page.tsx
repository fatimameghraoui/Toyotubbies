"use client";

import { useRouter } from "next/navigation";
import { OptionRow, TextField } from "@/components/client-side/form";
import { OnboardingHeader } from "@/components/client-side/headers";
import { QIcon } from "@/components/client-side/icon";
import { useOnboarding, type IdDocType } from "@/components/client-side/onboarding-store";
import { QButton } from "@/components/client-side/q-button";
import { BottomActions, Screen, ScreenBody, ScreenTitle } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { cn } from "@/lib/utils";

// Figma: A04 · Pièce d’identité (21:6404)
// Photos stay in the browser (only the file name is kept). Prototype = synthetic data only.
const t = copy.idDocument;
const TYPES: IdDocType[] = ["cnib", "permis", "passeport"];

function PhotoSlot({
  id,
  label,
  fileName,
  onPick,
}: {
  id: string;
  label: string;
  fileName: string;
  onPick: (name: string) => void;
}) {
  const done = fileName !== "";
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex h-[106px] min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-[7px] rounded-qist-field border border-dashed p-1.5 has-focus-visible:ring-3 has-focus-visible:ring-qist-primary-ring",
        done ? "border-qist-primary bg-qist-primary-soft" : "border-qist-line bg-qist-surface",
      )}
    >
      <input
        id={id}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => onPick(e.target.files?.[0]?.name ?? "")}
      />
      <QIcon name="camera" size={20} />
      <span className="text-[13px] leading-[17px] font-semibold text-qist-ink">{label}</span>
      <span className="text-[11px] leading-[14px] font-medium text-qist-link">
        {done ? t.photoAdded : t.takePhoto}
      </span>
    </label>
  );
}

export default function IdDocumentPage() {
  const router = useRouter();
  const { data, update } = useOnboarding();
  const valid = data.idFrontName !== "" && data.idBackName !== "" && /^\d{18}$/.test(data.nin);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (valid) router.push("/client-side/inscription/selfie");
  }

  return (
    <Screen>
      <OnboardingHeader step={4} />
      <form onSubmit={onSubmit} className="flex flex-1 flex-col">
        <ScreenBody className="gap-3.5 pt-2 pb-3">
          <ScreenTitle title={t.title} subtitle={t.subtitle} />
          <fieldset className="flex w-full flex-col gap-1.5">
            <legend className="sr-only">{t.title}</legend>
            {TYPES.map((type) => (
              <OptionRow
                key={type}
                name="idType"
                value={type}
                label={t.types[type]}
                selected={data.idType === type}
                onSelect={() => update({ idType: type })}
              />
            ))}
          </fieldset>
          <div className="flex w-full gap-2">
            <PhotoSlot
              id="idFront"
              label={t.front}
              fileName={data.idFrontName}
              onPick={(name) => update({ idFrontName: name })}
            />
            <PhotoSlot
              id="idBack"
              label={t.backSide}
              fileName={data.idBackName}
              onPick={(name) => update({ idBackName: name })}
            />
          </div>
          <TextField
            id="nin"
            label={t.nin}
            placeholder={t.ninPlaceholder}
            inputMode="numeric"
            dir="ltr"
            value={data.nin}
            onChange={(e) => update({ nin: e.target.value.replace(/\D/g, "").slice(0, 18) })}
          />
          <p className="w-full text-xs leading-4 text-qist-muted">{t.privacy}</p>
        </ScreenBody>
        <BottomActions>
          <QButton type="submit" disabled={!valid}>
            {copy.common.continue}
          </QButton>
        </BottomActions>
      </form>
    </Screen>
  );
}
