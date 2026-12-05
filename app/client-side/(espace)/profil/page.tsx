"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDemo, type SupportRequest } from "@/components/client-side/demo-store";
import { PageHeader } from "@/components/client-side/headers";
import { InstallAppButton } from "@/components/pwa/pwa";
import { QIcon } from "@/components/client-side/icon";
import { Card, Divider, Screen, ScreenBody } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { formatNumber, maskPhone } from "@/lib/client-side/format";
import { remainingDa } from "@/lib/client-side/ledger";
import { cn } from "@/lib/utils";

// Figma: 11 · Profil et réglages (21:6791).
// Rows either do something real in the demo (send a request a human handles) or say "Bientôt":
// no row leads into the signup steps or to an unrelated screen.
const t = copy.profile;
const r = t.rows;

type Row = { label: string; action?: SupportRequest; danger?: boolean };
const SECTIONS: { title: string; rows: Row[] }[] = [
  { title: t.sections.account, rows: [{ label: r.personalData }, { label: r.idDocument }, { label: r.income }] },
  { title: t.sections.payments, rows: [{ label: r.personalCard }, { label: r.ccp }] },
  {
    title: t.sections.support,
    rows: [
      { label: r.requestReview, action: "review" },
      { label: r.contest, action: "contest" },
    ],
  },
  { title: t.sections.preferences, rows: [{ label: r.language }, { label: r.notifications }] },
  { title: t.sections.security, rows: [{ label: r.biometric }, { label: r.pin }, { label: r.sessions }] },
  { title: t.sections.help, rows: [{ label: r.faq }, { label: r.deleteAccount, action: "deletion", danger: true }] },
];

const rowText = "text-[13px] leading-[17px] font-medium whitespace-pre";

export default function ProfilePage() {
  const { profile, plans, requests, request, notify, deleteAccount } = useDemo();
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const usedDa = remainingDa(plans);
  const usedRatio = profile.levelCapDa ? Math.min(100, (usedDa / profile.levelCapDa) * 100) : 0;

  function run(action: SupportRequest) {
    // Account deletion is irreversible: ask for a second tap before sending the request.
    if (action === "deletion" && !confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    // A sign-up account is the user's own: deleted at once with all its rows. The demo client stays a
    // request handled by a person (it holds the scripted story).
    if (action === "deletion" && !profile.isDemo) {
      void deleteAccount().then((r) => (r.ok ? router.replace("/client-side") : notify(r.message)));
      return;
    }
    void request(action).then((r) => {
      if (r.ok) notify(t.requestSent[action]);
    });
  }

  return (
    <Screen>
      <PageHeader title={t.title} action={<InstallAppButton label={copy.install} />} />
      <ScreenBody className="gap-3.5 pt-3 pb-4">
        <Card>
          <div className="flex w-full items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex items-center justify-center rounded-full bg-qist-primary-soft p-2.5">
                <QIcon name="user-red" size={20} />
              </span>
              <div className="flex flex-col gap-[3px]">
                <p className="text-lg leading-6 font-semibold text-qist-ink">
                  {profile.firstName} {profile.lastName}
                </p>
                <p className="text-xs leading-4 text-qist-muted" dir="ltr">
                  {maskPhone(profile.phoneDigits)}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-qist-success-soft px-[9px] py-1.5 text-[11px] leading-[15px] font-semibold text-qist-success">
              {t.verified}
            </span>
          </div>
        </Card>

        <section className="flex w-full flex-col gap-3 rounded-qist-card bg-qist-primary-soft p-[15px]">
          <h2 className="text-base leading-[21px] font-semibold text-qist-ink">{t.level}</h2>
          <div className="flex w-full items-center justify-between text-[13px] leading-[17px]">
            <p className="text-qist-muted">{t.used}</p>
            <p className="font-semibold text-qist-ink">
              {formatNumber(usedDa)} / {formatNumber(profile.levelCapDa)} DA
            </p>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={profile.levelCapDa}
            aria-valuenow={usedDa}
            aria-label={t.used}
            className="h-1.5 w-full overflow-hidden rounded-full bg-qist-line"
          >
            <div className="h-1.5 rounded-full bg-qist-primary" style={{ width: `${usedRatio}%` }} />
          </div>
          <p className="text-[13px] leading-[17px] font-semibold text-qist-link">{t.levels}</p>
          <p className="text-xs leading-4 text-qist-muted">{t.levelsNote}</p>
        </section>

        {SECTIONS.map((section) => (
          <Card key={section.title} as="section" className="gap-3">
            <h2 className="text-[15px] leading-5 font-semibold text-qist-ink">{section.title}</h2>
            <ul className="flex w-full flex-col gap-3">
              {section.rows.map((row, i) => {
                const sent = row.action ? requests.includes(row.action) : false;
                return (
                  <li key={row.label} className="flex flex-col gap-3">
                    {i > 0 ? <Divider /> : null}
                    {row.action ? (
                      <button
                        type="button"
                        onClick={() => run(row.action!)}
                        disabled={sent}
                        className="flex w-full items-center justify-between gap-2 text-start"
                      >
                        <span className={cn(rowText, row.danger ? "text-qist-danger" : "text-qist-ink")}>
                          {row.action === "deletion" && confirmDelete && !sent ? t.confirmDelete : row.label}
                        </span>
                        {sent ? (
                          <span className="text-[11px] leading-[15px] font-semibold text-qist-success">{t.sent}</span>
                        ) : (
                          <QIcon name="chevron-next" size={14} className="rtl:-scale-x-100" />
                        )}
                      </button>
                    ) : (
                      <div className="flex w-full items-center justify-between gap-2">
                        <span dir="auto" className={cn(rowText, "text-qist-ink")}>
                          {row.label}
                        </span>
                        <span className="rounded-full bg-qist-bg px-2 py-0.5 text-[11px] leading-[15px] font-medium text-qist-muted">
                          {t.soon}
                        </span>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        ))}
      </ScreenBody>
    </Screen>
  );
}
