"use client";

import { useState } from "react";
import { adminCopy } from "@/lib/admin/copy";
import { formatDa, formatNumber } from "@/lib/client-side/format";
import { cn } from "@/lib/utils";

// Small dependency-free charts for the CEO console. Colours come from validated chart tokens
// (--viz-* in app/admin/layout.tsx); text always uses the app's text tokens, never the series colour.
const t = adminCopy.charts;

const DAY = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const formatDay = (iso: string) => DAY.format(Date.parse(`${iso}T00:00:00Z`));

/** Round an axis maximum up to 1, 2 or 5 × 10^n. */
function niceMax(max: number): number {
  if (max <= 0) return 1000;
  const pow = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 5, 10].find((m) => m * pow >= max) ?? 10;
  return step * pow;
}

const compact = (n: number) => (n >= 10_000 ? `${formatNumber(Math.round(n / 1000))} k` : formatNumber(n));

function Tooltip({ title, value, visible }: { title: string; value: string; visible: boolean }) {
  return (
    <span
      role="tooltip"
      className={cn(
        "pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 rounded-qist-field bg-qist-ink px-2.5 py-1.5 text-start whitespace-nowrap shadow-lg transition-opacity",
        visible ? "opacity-100" : "opacity-0",
      )}
    >
      <span className="block text-[11px] leading-4 text-white/70">{title}</span>
      <span className="block text-[13px] leading-[18px] font-semibold text-white">{value}</span>
    </span>
  );
}

/** One series of daily amounts as columns (≤ 24 px, rounded top, square at the baseline). */
export function DailyColumns({ points, label }: { points: { date: string; value: number }[]; label: string }) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(...points.map((p) => p.value)));
  const ticks = [max, max / 2, 0];
  const peak = points.reduce((best, p, i) => (p.value > (points[best]?.value ?? 0) ? i : best), 0);
  const empty = points.every((p) => p.value === 0);

  return (
    <div className="flex flex-col gap-2">
      <div className="relative flex h-[200px] gap-2">
        {/* y axis */}
        <div className="flex w-10 shrink-0 flex-col justify-between pb-6 text-end text-[11px] leading-none text-qist-muted tabular-nums">
          {ticks.map((v) => (
            <span key={v} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">
              {compact(v)}
            </span>
          ))}
        </div>
        <div className="relative flex-1">
          {/* gridlines */}
          <div aria-hidden className="absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
            {ticks.map((v) => (
              <span key={v} className="h-px w-full bg-(--viz-grid)" />
            ))}
          </div>
          {empty ? (
            <p className="absolute top-[40%] left-1/2 -translate-x-1/2 bg-qist-surface px-2 text-[13px] whitespace-nowrap text-qist-muted">{t.empty}</p>
          ) : null}
          <ol aria-label={label} className="absolute inset-0 flex">
            {points.map((p, i) => {
              const h = (p.value / max) * 100;
              const showTick = (points.length - 1 - i) % 3 === 0; // every 3rd day, ending on today
              return (
                <li key={p.date} className="relative flex h-full flex-1 flex-col">
                  <button
                    type="button"
                    aria-label={`${formatDay(p.date)} : ${formatDa(p.value)}`}
                    onMouseEnter={() => setActive(i)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                    className="group relative flex flex-1 items-end justify-center rounded-sm outline-none focus-visible:bg-qist-primary-soft/60"
                  >
                    {p.value > 0 ? (
                      <span
                        className={cn(
                          "relative block w-[min(24px,60%)] rounded-t-[4px] bg-(--viz-series) transition-opacity",
                          active !== null && active !== i && "opacity-45",
                        )}
                        style={{ height: `${Math.max(h, 1.5)}%` }}
                      >
                        {i === peak && active === null ? (
                          <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-[11px] font-semibold whitespace-nowrap text-qist-ink tabular-nums">
                            {compact(p.value)}
                          </span>
                        ) : null}
                      </span>
                    ) : null}
                    <Tooltip title={formatDay(p.date)} value={formatDa(p.value)} visible={active === i} />
                  </button>
                  <span aria-hidden className="h-6 pt-1.5 text-center text-[11px] leading-none whitespace-nowrap text-qist-muted">
                    {showTick ? formatDay(p.date) : ""}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <details className="text-[13px]">
        <summary className="cursor-pointer text-qist-link select-none">{t.showTable}</summary>
        <table className="mt-2 w-full text-start tabular-nums">
          <thead>
            <tr className="text-qist-muted">
              <th className="py-1 text-start font-medium">{t.date}</th>
              <th className="py-1 text-end font-medium">{t.amount}</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.date} className="border-t border-qist-line">
                <td className="py-1">{formatDay(p.date)}</td>
                <td className="py-1 text-end">{formatDa(p.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

/** Ordered steps of the till flow as horizontal bars, count at the tip, share in the tooltip. */
export function Funnel({ steps }: { steps: { label: string; count: number }[] }) {
  const [active, setActive] = useState<number | null>(null);
  const top = Math.max(steps[0]?.count ?? 0, 1);
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((s, i) => {
        const pct = `${Math.round((s.count / top) * 100)} %`;
        return (
          <li key={s.label} className="flex flex-col gap-1">
            <span className="text-[13px] leading-[18px] text-qist-ink">{s.label}</span>
            <button
              type="button"
              aria-label={`${s.label} : ${s.count}, ${t.ofCreated(pct)}`}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              className="flex h-7 items-center gap-2 rounded-sm outline-none focus-visible:bg-qist-primary-soft/60"
            >
              <span className="relative flex h-full flex-1 items-center">
                <span
                  className="relative block h-5 rounded-e-[4px] bg-(--viz-series)"
                  style={{ width: s.count ? `${Math.max((s.count / top) * 100, 1.5)}%` : "0%" }}
                >
                  <Tooltip title={s.label} value={t.ofCreated(pct)} visible={active === i} />
                </span>
                <span className="ms-2 text-[13px] font-semibold text-qist-ink tabular-nums">{s.count}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

const PART_STYLE = {
  paidDa: { color: "bg-(--viz-good)", icon: "✓" },
  upcomingDa: { color: "bg-(--viz-series)", icon: "◷" },
  lateDa: { color: "bg-(--viz-critical)", icon: "!" },
} as const;

/** One whole (monthly installments) split into paid / upcoming / late; 2 px surface gaps between parts. */
export function RepaymentBar({ parts }: { parts: Record<keyof typeof PART_STYLE, number> }) {
  const [active, setActive] = useState<string | null>(null);
  const keys = Object.keys(PART_STYLE) as (keyof typeof PART_STYLE)[];
  const total = keys.reduce((s, k) => s + parts[k], 0);
  if (!total) return <p className="text-[13px] text-qist-muted">{t.noRepayment}</p>;
  const share = (k: keyof typeof PART_STYLE) => `${Math.round((parts[k] / total) * 100)} %`;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex h-4 w-full gap-[2px]">
        {keys
          .filter((k) => parts[k] > 0)
          .map((k) => (
            <button
              key={k}
              type="button"
              aria-label={`${t.repaymentParts[k]} : ${formatDa(parts[k])} (${share(k)})`}
              onMouseEnter={() => setActive(k)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(k)}
              onBlur={() => setActive(null)}
              className={cn("relative h-full rounded-[4px] outline-none focus-visible:ring-3 focus-visible:ring-qist-primary-ring", PART_STYLE[k].color)}
              style={{ flexGrow: parts[k], flexBasis: 0, minWidth: 6 }}
            >
              <Tooltip title={t.repaymentParts[k]} value={`${formatDa(parts[k])} · ${share(k)}`} visible={active === k} />
            </button>
          ))}
      </div>
      <ul className="flex flex-col gap-2">
        {keys.map((k) => (
          <li key={k} className="flex items-center justify-between gap-3 text-[13px] leading-[18px]">
            <span className="flex items-center gap-2 text-qist-ink">
              <span
                aria-hidden
                className={cn("flex size-4 items-center justify-center rounded-full text-[10px] leading-none font-bold text-white", PART_STYLE[k].color)}
              >
                {PART_STYLE[k].icon}
              </span>
              {t.repaymentParts[k]}
            </span>
            <span className="font-semibold text-qist-ink tabular-nums">
              {formatDa(parts[k])} <span className="font-normal text-qist-muted">· {share(k)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
