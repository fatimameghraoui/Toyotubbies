"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { TextField } from "@/components/client-side/form";
import { OnboardingHeader } from "@/components/client-side/headers";
import { useOnboarding } from "@/components/client-side/onboarding-store";
import { QButton } from "@/components/client-side/q-button";
import { BottomActions, Screen, ScreenBody, ScreenTitle } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { cn } from "@/lib/utils";
import { communesOf } from "@/lib/mock/wilayas";

// Figma: A03 · Votre identité (21:6338)
const t = copy.identity;
const MIN_AGE = 18;

/** "JJ/MM/AAAA" -> age in years, or null if the date is invalid. */
function ageFrom(value: string): number | null {
  const m = value.match(/^(\d{2})\s*\/\s*(\d{2})\s*\/\s*(\d{4})$/);
  if (!m) return null;
  const [, dd, mm, yyyy] = m;
  const birth = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
  if (birth.getDate() !== Number(dd) || birth.getMonth() !== Number(mm) - 1) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  if (now < new Date(now.getFullYear(), birth.getMonth(), birth.getDate())) age -= 1;
  return age;
}

/** Keeps digits and inserts " / " separators while typing. */
function maskDate(raw: string): string {
  const d = raw.replace(/\D/g, "").slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter(Boolean).join(" / ");
}

export default function IdentityPage() {
  const router = useRouter();
  const { data, update } = useOnboarding();
  const age = ageFrom(data.birthDate);
  const tooYoung = age !== null && age < MIN_AGE;
  const communes = communesOf(data.wilaya);

  const valid =
    data.lastName.trim() !== "" &&
    data.firstName.trim() !== "" &&
    age !== null &&
    !tooYoung &&
    data.birthPlace.trim() !== "" &&
    data.wilaya !== null &&
    data.commune !== "" &&
    data.address.trim() !== "";

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (valid) router.push("/client-side/inscription/piece-identite");
  }

  return (
    <Screen>
      <OnboardingHeader step={2} />
      <form onSubmit={onSubmit} className="flex flex-1 flex-col">
        <ScreenBody className="gap-2 pt-2 pb-3">
          <ScreenTitle title={t.title} subtitle={t.subtitle} />
          <p className="rounded-qist-field bg-qist-warning-soft px-3 py-2 text-xs leading-[17px] text-qist-warning">{t.syntheticNote}</p>
          <TextField
            id="lastName"
            label={t.lastName}
            placeholder={t.lastNamePlaceholder}
            autoComplete="family-name"
            value={data.lastName}
            onChange={(e) => update({ lastName: e.target.value })}
          />
          <TextField
            id="firstName"
            label={t.firstName}
            placeholder={t.firstNamePlaceholder}
            autoComplete="given-name"
            value={data.firstName}
            onChange={(e) => update({ firstName: e.target.value })}
          />
          <TextField
            id="birthDate"
            label={t.birthDate}
            placeholder={t.birthDatePlaceholder}
            inputMode="numeric"
            autoComplete="bday"
            value={data.birthDate}
            aria-invalid={tooYoung || undefined}
            aria-describedby="age-notice"
            onChange={(e) => update({ birthDate: maskDate(e.target.value) })}
          />
          <TextField
            id="birthPlace"
            label={t.birthPlace}
            placeholder={t.birthPlacePlaceholder}
            value={data.birthPlace}
            onChange={(e) => update({ birthPlace: e.target.value })}
          />

          <div className="flex w-full flex-col gap-1">
            <span id="wilaya-label" className="text-xs leading-4 font-medium text-qist-muted">
              {t.wilaya}
            </span>
            <Link
              href="/client-side/inscription/wilaya"
              aria-labelledby="wilaya-label"
              className="flex h-11 w-full items-center justify-between rounded-qist-field border border-qist-line bg-qist-surface p-3 focus-visible:border-qist-primary"
            >
              <span className={cn("text-sm leading-[18px]", data.wilaya ? "text-qist-ink" : "text-qist-muted")}>
                {data.wilaya ?? t.wilayaPlaceholder}
              </span>
              <span aria-hidden className="relative -top-[2.5px] text-[15px] leading-5 font-medium text-qist-link">
                ⌄
              </span>
            </Link>
          </div>

          <div className="flex w-full flex-col gap-1">
            <label htmlFor="commune" className="text-xs leading-4 font-medium text-qist-muted">
              {t.commune}
            </label>
            <div className="relative">
              <select
                id="commune"
                value={data.commune}
                disabled={communes.length === 0}
                onChange={(e) => update({ commune: e.target.value })}
                className={cn(
                  "h-11 w-full appearance-none rounded-qist-field border border-qist-line bg-qist-surface ps-3 pe-8 text-sm leading-[18px] outline-none focus:border-qist-primary",
                  data.commune ? "text-qist-ink" : "text-qist-muted",
                )}
              >
                <option value="">{t.communePlaceholder}</option>
                {communes.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <span
                aria-hidden
                className="pointer-events-none absolute end-3 top-[calc(50%-2.5px)] -translate-y-1/2 text-[15px] leading-5 font-medium text-qist-link"
              >
                ⌄
              </span>
            </div>
          </div>

          <TextField
            id="address"
            label={t.address}
            placeholder={t.addressPlaceholder}
            autoComplete="street-address"
            value={data.address}
            onChange={(e) => update({ address: e.target.value })}
          />
          <p
            id="age-notice"
            className={cn("w-full text-xs leading-4", tooYoung ? "font-medium text-qist-danger" : "text-qist-muted")}
          >
            {t.ageNotice}
          </p>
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
