import { copy } from "@/lib/client-side/copy";
import { formatDa } from "@/lib/client-side/format";
import { formatLongDate } from "@/lib/client-side/ledger";
import { cn } from "@/lib/utils";
import { todayIso, type Plan } from "@/lib/mock/client-side";
import { QIcon } from "./icon";
import { Divider } from "./screen";

const t = copy.plans;

export function installmentLabel(index: number, months: number): string {
  return index === 0 ? t.downPayment : t.installment(index, months);
}

/** Payment schedule rows (Figma "Vos échéances"): paid, late or upcoming. */
export function ScheduleList({ plan }: { plan: Plan }) {
  return (
    <ol className="flex w-full flex-col gap-2.5">
      {plan.installments.map((item) => {
        const paid = Boolean(item.paidOn);
        const late = !paid && item.dueDate < todayIso();
        return (
          <li key={item.id} className="flex flex-col gap-2.5">
            <div className="flex w-full items-center gap-2.5">
              <span
                className={cn(
                  "flex size-[30px] shrink-0 items-center justify-center rounded-full",
                  paid ? "bg-qist-success-soft" : late ? "bg-qist-danger-soft" : "bg-qist-primary-soft",
                )}
              >
                <QIcon name={paid ? "check-green-sm" : "calendar-red"} size={18} />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="text-sm leading-[19px] font-semibold text-qist-ink">{formatLongDate(item.dueDate)}</p>
                <p className="text-xs leading-4 text-qist-muted">{installmentLabel(item.index, plan.months)}</p>
              </div>
              <div className="flex flex-col items-end gap-0.5">
                <p className="text-sm leading-[19px] font-semibold whitespace-nowrap text-qist-ink">
                  {formatDa(item.amountDa)}
                </p>
                {paid ? (
                  <span className="rounded-full bg-qist-success-soft px-2.5 py-1 text-xs leading-4 font-medium text-qist-black">
                    {t.paid}
                  </span>
                ) : late ? (
                  <span className="rounded-full bg-qist-danger-soft px-2.5 py-1 text-xs leading-4 font-semibold text-qist-danger">
                    {t.late}
                  </span>
                ) : null}
              </div>
            </div>
            <Divider />
          </li>
        );
      })}
    </ol>
  );
}
