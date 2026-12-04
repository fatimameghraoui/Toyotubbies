import { cn } from "@/lib/utils";
import { QIcon } from "./icon";

const TONES = {
  pending: { icon: "status-pending", badge: "bg-qist-warning-soft text-qist-warning" },
  approved: { icon: "status-approved", badge: "bg-qist-success-soft text-qist-success" },
  review: { icon: "status-review", badge: "bg-qist-danger-soft text-qist-danger" },
} as const;

/** Pink result panel used by A08 / A09 / A10. */
export function StatusResult({
  tone,
  badge,
  body,
  amount,
}: {
  tone: keyof typeof TONES;
  badge: string;
  body: string;
  amount?: string;
}) {
  const t = TONES[tone];
  return (
    <section
      aria-live="polite"
      className="flex w-full flex-col items-center justify-center gap-3.5 rounded-qist-panel bg-qist-primary-soft p-6"
    >
      <div className="flex items-center justify-center rounded-full bg-qist-surface p-3.5">
        <QIcon name={t.icon} size={32} />
      </div>
      {amount ? (
        <p className="text-[38px] leading-[49px] font-semibold whitespace-nowrap text-qist-ink">{amount}</p>
      ) : null}
      <p className={cn("rounded-full p-2 text-[13px] leading-[17px] font-semibold whitespace-nowrap", t.badge)}>
        {badge}
      </p>
      <p className="w-full text-center text-sm leading-[18px] text-qist-ink">{body}</p>
    </section>
  );
}
