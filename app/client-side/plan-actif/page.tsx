import { QIcon } from "@/components/client-side/icon";
import { QButtonLink, TextLink } from "@/components/client-side/q-button";
import { BottomActions, Divider, Screen } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { formatDa } from "@/lib/client-side/format";
import { demoPlan } from "@/lib/mock/client-side";

// Figma: "client side after scanning the qr code" (21:7239)
const t = copy.planActive;

export default function PlanActivePage() {
  return (
    <Screen>
      <main className="flex w-full flex-1 flex-col gap-4 px-5 pt-4 pb-3">
        <header className="flex w-full flex-col items-center gap-2 text-center">
          <div className="flex size-[68px] items-center justify-center rounded-full bg-qist-primary">
            <QIcon name="check-white" size={32} />
          </div>
          <h1 className="text-2xl leading-8 font-semibold text-qist-ink">{t.title}</h1>
          <p className="text-[13px] leading-[17px] text-qist-muted">{t.subtitle(demoPlan.id, demoPlan.months)}</p>
        </header>

        <section className="flex w-full flex-col gap-2.5 rounded-qist-card border border-qist-line bg-qist-surface p-4">
          <h2 className="text-xl leading-[27px] font-semibold text-qist-ink">{t.scheduleTitle}</h2>
          <ol className="flex w-full flex-col gap-2.5">
            {demoPlan.schedule.map((item) => {
              const paid = item.status === "paid";
              return (
                <li key={item.id} className="flex flex-col gap-2.5">
                  <div className="flex w-full items-center gap-2.5">
                    <span
                      className={`flex size-[30px] shrink-0 items-center justify-center rounded-full ${paid ? "bg-qist-success-soft" : "bg-qist-primary-soft"}`}
                    >
                      <QIcon name={paid ? "check-green-sm" : "calendar-red"} size={18} />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <p className="text-sm leading-[19px] font-semibold text-qist-ink">{item.date}</p>
                      <p className="text-xs leading-4 text-qist-muted">{item.label}</p>
                    </div>
                    <div className="flex flex-col items-end gap-0.5">
                      <p className="text-sm leading-[19px] font-semibold whitespace-nowrap text-qist-ink">
                        {formatDa(item.amountDa)}
                      </p>
                      {paid ? (
                        <span className="rounded-full bg-qist-success-soft px-2.5 py-1 text-xs leading-4 font-medium text-qist-black">
                          {t.paid}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <Divider />
                </li>
              );
            })}
          </ol>
          <div className="flex w-full items-center gap-2 text-sm leading-[19px]">
            <p className="flex-1 text-qist-muted">{t.total}</p>
            <p className="font-medium whitespace-nowrap text-qist-ink">{formatDa(demoPlan.totalDa)}</p>
          </div>
        </section>

        <div className="flex w-full items-center gap-2.5 rounded-qist-field bg-qist-primary-soft p-3">
          <QIcon name="bell" size={19} />
          <p className="flex-1 text-[13px] leading-[17px] text-qist-ink">{t.notice}</p>
        </div>
      </main>

      <BottomActions className="items-center pb-6">
        <QButtonLink href="/client-side/statistiques" size="lg">
          {t.viewPlan}
        </QButtonLink>
        <TextLink href="/client-side/carte" className="text-sm leading-[19px]">
          {t.home}
        </TextLink>
      </BottomActions>
    </Screen>
  );
}
