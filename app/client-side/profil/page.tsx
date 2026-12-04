import Link from "next/link";
import { PageHeader } from "@/components/client-side/headers";
import { QIcon } from "@/components/client-side/icon";
import { Card, Divider, Screen, ScreenBody } from "@/components/client-side/screen";
import { TabBar } from "@/components/client-side/tab-bar";
import { copy } from "@/lib/client-side/copy";
import { formatNumber, maskPhone } from "@/lib/client-side/format";
import { cn } from "@/lib/utils";
import { demoClient } from "@/lib/mock/client-side";

// Figma: 11 · Profil et réglages (21:6791). Rows without a designed screen have no link yet.
const t = copy.profile;
const r = t.rows;

type Row = { label: string; href?: string; danger?: boolean };
const SECTIONS: { title: string; rows: Row[] }[] = [
  {
    title: t.sections.account,
    rows: [
      { label: r.personalData, href: "/client-side/inscription/identite" },
      { label: r.idDocument, href: "/client-side/inscription/piece-identite" },
      { label: r.income, href: "/client-side/inscription/revenus" },
    ],
  },
  {
    title: t.sections.payments,
    rows: [{ label: r.personalCard, href: "/client-side/recharger" }, { label: r.ccp, href: "/client-side/notifications" }],
  },
  {
    title: t.sections.support,
    rows: [{ label: r.requestReview }, { label: r.contest }],
  },
  {
    title: t.sections.preferences,
    rows: [{ label: r.language }, { label: r.notifications, href: "/client-side/notifications" }],
  },
  { title: t.sections.security, rows: [{ label: r.biometric }, { label: r.pin }, { label: r.sessions }] },
  { title: t.sections.help, rows: [{ label: r.faq }, { label: r.deleteAccount, danger: true }] },
];

function RowContent({ row }: { row: Row }) {
  return (
    <>
      <span
        dir="auto"
        className={cn(
          "text-[13px] leading-[17px] font-medium whitespace-pre",
          row.danger ? "text-qist-danger" : "text-qist-ink",
        )}
      >
        {row.label}
      </span>
      <QIcon name="chevron-next" size={14} className="rtl:-scale-x-100" />
    </>
  );
}

export default function ProfilePage() {
  const usedRatio = (demoClient.levelUsedDa / demoClient.levelCapDa) * 100;

  return (
    <Screen>
      <PageHeader title={t.title} />
      <ScreenBody className="gap-3.5 pt-3 pb-4">
        <Card>
          <div className="flex w-full items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex items-center justify-center rounded-full bg-qist-primary-soft p-2.5">
                <QIcon name="user-red" size={20} />
              </span>
              <div className="flex flex-col gap-[3px]">
                <p className="text-lg leading-6 font-semibold text-qist-ink">
                  {demoClient.firstName} {demoClient.lastName}
                </p>
                <p className="text-xs leading-4 text-qist-muted" dir="ltr">
                  {maskPhone(demoClient.phoneDigits)}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-qist-success-soft px-[9px] py-1.5 text-[11px] leading-[15px] font-semibold text-qist-success">
              {t.verified}
            </span>
          </div>
        </Card>

        <section className="flex w-full flex-col gap-3 rounded-qist-card bg-qist-primary-soft p-3.5">
          <h2 className="text-base leading-[21px] font-semibold text-qist-ink">{t.level}</h2>
          <div className="flex w-full items-center justify-between text-[13px] leading-[17px]">
            <p className="text-qist-muted">{t.used}</p>
            <p className="font-semibold text-qist-ink">
              {formatNumber(demoClient.levelUsedDa)} / {formatNumber(demoClient.levelCapDa)} DA
            </p>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={demoClient.levelCapDa}
            aria-valuenow={demoClient.levelUsedDa}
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
              {section.rows.map((row, i) => (
                <li key={row.label} className="flex flex-col gap-3">
                  {i > 0 ? <Divider /> : null}
                  {row.href ? (
                    <Link href={row.href} className="flex w-full items-center justify-between">
                      <RowContent row={row} />
                    </Link>
                  ) : (
                    <div className="flex w-full items-center justify-between">
                      <RowContent row={row} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </ScreenBody>
      <TabBar active="profile" />
    </Screen>
  );
}
