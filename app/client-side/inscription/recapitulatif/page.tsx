"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { OnboardingHeader } from "@/components/client-side/headers";
import { QIcon } from "@/components/client-side/icon";
import { useOnboarding } from "@/components/client-side/onboarding-store";
import { QButton } from "@/components/client-side/q-button";
import { BottomActions, Screen, ScreenBody, ScreenTitle } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { BRACKET_INCOME_DA } from "@/lib/client-side/eligibility";
import { formatNumber, maskPhone } from "@/lib/client-side/format";
import { demoClient } from "@/lib/mock/client-side";

// Figma: A07 · Récapitulatif et consentements (21:6575)
const t = copy.summary;

function Consent({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label
      htmlFor={id}
      className="flex w-full cursor-pointer items-start gap-2 rounded-qist-field border border-qist-line bg-qist-surface p-3 has-focus-visible:ring-3 has-focus-visible:ring-qist-primary-ring"
    >
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only" />
      {checked ? (
        <span aria-hidden className="flex size-5 shrink-0 items-center justify-center rounded-[4px] bg-qist-primary text-xs font-bold text-white">
          ✓
        </span>
      ) : (
        <QIcon name="checkbox-empty" size={20} />
      )}
      <span className="flex-1 text-[13px] leading-[17px] font-medium text-qist-ink">{label}</span>
    </label>
  );
}

export default function SummaryPage() {
  const router = useRouter();
  const { data } = useOnboarding();
  const [terms, setTerms] = useState(false);
  const [identityConsent, setIdentityConsent] = useState(false);

  // Empty fields fall back to the synthetic demo person so the screen can be opened directly.
  const fullName =
    `${data.firstName} ${data.lastName}`.trim() || `${demoClient.firstName} ${demoClient.lastName}`;
  const rows = [
    { label: t.phone, value: maskPhone(data.phoneDigits), href: "/client-side/inscription/telephone" },
    { label: t.identity, value: fullName, href: "/client-side/inscription/identite" },
    { label: t.address, value: `${data.wilaya ?? demoClient.wilaya}, Algérie`, href: "/client-side/inscription/identite" },
    { label: t.idDocument, value: copy.idDocument.types[data.idType], href: "/client-side/inscription/piece-identite" },
    { label: t.face, value: t.faceVerified, href: "/client-side/inscription/selfie" },
    {
      label: t.income,
      value: t.incomeValue(
        formatNumber(BRACKET_INCOME_DA[data.incomeBracket]),
        formatNumber(data.ongoingMonthlyDa),
      ),
      href: "/client-side/inscription/revenus",
    },
  ];

  return (
    <Screen>
      <OnboardingHeader step={6} />
      <ScreenBody className="gap-3.5 pt-2 pb-3">
        <ScreenTitle title={t.title} subtitle={t.subtitle} />
        <dl className="flex w-full flex-col gap-[7px] rounded-qist-card border border-qist-line bg-qist-surface p-3">
          {rows.map((r) => (
            <div key={r.label} className="flex w-full items-center justify-between p-1">
              <div className="flex flex-col gap-[3px] font-medium">
                <dt className="text-[11px] leading-[14px] text-qist-muted">{r.label}</dt>
                <dd className="text-[13px] leading-[17px] text-qist-ink" dir="auto">
                  {r.value}
                </dd>
              </div>
              <Link href={r.href} className="text-xs leading-4 font-semibold text-qist-link">
                {copy.common.edit}
              </Link>
            </div>
          ))}
        </dl>
        <Consent id="terms" label={t.consentTerms} checked={terms} onChange={setTerms} />
        <Consent id="identityConsent" label={t.consentIdentity} checked={identityConsent} onChange={setIdentityConsent} />
      </ScreenBody>
      <BottomActions>
        <QButton
          disabled={!terms || !identityConsent}
          onClick={() => router.push("/client-side/inscription/verification")}
        >
          {t.submit}
        </QButton>
      </BottomActions>
    </Screen>
  );
}
