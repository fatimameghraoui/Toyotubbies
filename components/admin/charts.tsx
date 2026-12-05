"use client";

import { useState } from "react";
import { adminCopy } from "@/lib/admin/copy";
import { formatDa, formatNumber } from "@/lib/client-side/format";
import { cn } from "@/lib/utils";

// Dependency-free charts for the CEO console, styled after the reference (smooth area lines, donut,
// progress bars). Colours: validated --viz-* tokens (app/admin/layout.tsx). Text always uses the app's
// ink tokens, never a series colour; every chart has a legend with icons and a hover/focus tooltip.
const t = adminCopy;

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

function Tooltip({ title, lines, visible }: { title: string; lines: { label: string; value: string; swatch?: string }[]; visible: boolean }) {
  return (
    <span
      role="tooltip"
      className={cn(
        "pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 rounded-qist-field bg-qist-ink px-2.5 py-1.5 text-start whitespace-nowrap shadow-lg transition-opacity",
        visible ? "opacity-100" : "opacity-0",
      )}
    >
      <span className="block text-[11px] leading-4 text-white/70">{title}</span>
      {lines.map((l) => (
        <span key={l.label} className="flex items-center gap-1.5 text-[12px] leading-[18px] text-white">
          {l.swatch ? <span aria-hidden className="size-2 rounded-full" style={{ background: l.swatch }} /> : null}
          {l.label} <span className="font-semibold">{l.value}</span>
        </span>
      ))}
    </span>
  );
}

// ------------------------------------------------------------------------------------------------
// Two daily series as smooth lines over a soft area (reference: "Total purchases" chart).

type Series = { key: string; label: string; color: string; values: number[] };

/** Monotone cubic (Fritsch–Carlson): smooth like the reference but never overshoots below zero. */
function smoothPath(xs: number[], ys: number[]): string {
  const n = xs.length;
  if (n < 2) return "";
  const dx = xs.slice(1).map((x, i) => x - xs[i]);
  const slope = ys.slice(1).map((y, i) => (y - ys[i]) / dx[i]);
  const m = ys.map((_, i) => (i === 0 ? slope[0] : i === n - 1 ? slope[n - 2] : slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / slope[i];
    const b = m[i + 1] / slope[i];
    const s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      m[i] = k * a * slope[i];
      m[i + 1] = k * b * slope[i];
    }
  }
  let d = `M${xs[0]},${ys[0]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${xs[i] + h},${ys[i] + m[i] * h} ${xs[i + 1] - h},${ys[i + 1] - m[i + 1] * h} ${xs[i + 1]},${ys[i + 1]}`;
  }
  return d;
}

export function ActivityChart({ dates, series }: { dates: string[]; series: Series[] }) {
  const [active, setActive] = useState<number | null>(null);
  const W = 640;
  const H = 200;
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)));
  const ticks = [max, (max * 3) / 4, max / 2, max / 4, 0];
  const x = (i: number) => (dates.length < 2 ? W / 2 : (i / (dates.length - 1)) * W);
  const y = (v: number) => H - (v / max) * H;
  const empty = series.every((s) => s.values.every((v) => v === 0));

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-wrap items-center gap-4 text-[12px] text-qist-muted">
        {series.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <span aria-hidden className="h-[3px] w-4 rounded-full" style={{ background: s.color }} />
            {s.label}
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <div className="flex h-[200px] w-10 shrink-0 flex-col justify-between text-end text-[11px] leading-none text-qist-muted tabular-nums">
          {ticks.map((v, i) => (
            <span key={v} className={cn(i === 0 ? "" : i === ticks.length - 1 ? "" : "-translate-y-1/2")}>
              {compact(v)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block h-[200px] w-full overflow-visible" aria-hidden>
            <defs>
              {series.map((s) => (
                <linearGradient key={s.key} id={`area-${s.key}`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={s.color} stopOpacity="0.16" />
                  <stop offset="100%" stopColor={s.color} stopOpacity="0" />
                </linearGradient>
              ))}
            </defs>
            {ticks.map((v) => (
              <line key={v} x1={0} x2={W} y1={y(v)} y2={y(v)} stroke="var(--viz-grid)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            ))}
            {series.map((s) => {
              const xs = s.values.map((_, i) => x(i));
              const ys = s.values.map((v) => y(v));
              const line = smoothPath(xs, ys);
              return (
                <g key={s.key}>
                  <path d={`${line} L${x(s.values.length - 1)},${H} L${x(0)},${H} Z`} fill={`url(#area-${s.key})`} />
                  <path d={line} fill="none" stroke={s.color} strokeWidth={2.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                </g>
              );
            })}
            {active !== null ? (
              <line x1={x(active)} x2={x(active)} y1={0} y2={H} stroke="var(--viz-grid)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
            ) : null}
          </svg>
          {/* Markers for the hovered day: HTML so they stay round despite the stretched SVG. */}
          {active !== null
            ? series.map((s) => (
                <span
                  key={s.key}
                  aria-hidden
                  className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
                  style={{ left: `${(x(active) / W) * 100}%`, top: `${(y(s.values[active]) / H) * 100}%`, background: s.color }}
                />
              ))
            : null}
          {empty ? (
            <p className="absolute top-[40%] left-1/2 -translate-x-1/2 bg-qist-surface px-2 text-[13px] whitespace-nowrap text-qist-muted">{t.charts.empty}</p>
          ) : null}
          {/* Hit targets: one column per day, wider than the line. */}
          <ol className="absolute inset-0 flex" aria-label={t.activity.title}>
            {dates.map((d, i) => (
              <li key={d} className="relative h-full flex-1">
                <button
                  type="button"
                  aria-label={`${formatDay(d)} : ${series.map((s) => `${s.label} ${formatDa(s.values[i])}`).join(", ")}`}
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="absolute inset-0 rounded-sm outline-none focus-visible:bg-qist-primary-soft/40"
                >
                  <span className="absolute top-0 left-1/2">
                    <Tooltip
                      title={formatDay(d)}
                      visible={active === i}
                      lines={series.map((s) => ({ label: s.label, value: formatDa(s.values[i]), swatch: s.color }))}
                    />
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <div aria-hidden className="mt-2 flex text-[11px] text-qist-muted">
            {dates.map((d, i) => (
              <span key={d} className="flex-1 text-center whitespace-nowrap">
                {(dates.length - 1 - i) % 3 === 0 ? formatDay(d) : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
      <details className="text-[13px]">
        <summary className="cursor-pointer text-qist-link select-none">{t.charts.showTable}</summary>
        <table className="mt-2 w-full tabular-nums">
          <thead>
            <tr className="text-qist-muted">
              <th className="py-1 text-start font-medium">{t.charts.date}</th>
              {series.map((s) => (
                <th key={s.key} className="py-1 text-end font-medium">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dates.map((d, i) => (
              <tr key={d} className="border-t border-qist-line">
                <td className="py-1">{formatDay(d)}</td>
                {series.map((s) => (
                  <td key={s.key} className="py-1 text-end">
                    {formatDa(s.values[i])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// Repayment donut (reference: "Top products sales"). Status colours, each with an icon in the legend.

const PART_STYLE = {
  paidDa: { color: "var(--color-qist-success)", icon: "✓" },
  upcomingDa: { color: "var(--viz-upcoming)", icon: "◷" },
  lateDa: { color: "var(--color-qist-primary)", icon: "!" },
} as const;
type PartKey = keyof typeof PART_STYLE;

export function RepaymentDonut({ parts }: { parts: Record<PartKey, number> }) {
  const [active, setActive] = useState<PartKey | null>(null);
  const keys = Object.keys(PART_STYLE) as PartKey[];
  const total = keys.reduce((s, k) => s + parts[k], 0);
  if (!total) return <p className="text-[13px] text-qist-muted">{t.charts.noRepayment}</p>;

  const R = 42;
  const C = 2 * Math.PI * R;
  const GAP = keys.filter((k) => parts[k] > 0).length > 1 ? 1.6 : 0; // surface gap between segments
  let offset = 0;
  const share = (k: PartKey) => `${Math.round((parts[k] / total) * 100)} %`;
  const shown = active ?? null;

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative size-[190px]">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
          <circle cx="50" cy="50" r={R} fill="none" stroke="var(--viz-grid)" strokeWidth="12" />
          {keys
            .filter((k) => parts[k] > 0)
            .map((k) => {
              const len = (parts[k] / total) * C;
              const el = (
                <circle
                  key={k}
                  cx="50"
                  cy="50"
                  r={R}
                  fill="none"
                  stroke={PART_STYLE[k].color}
                  strokeWidth={active === k ? 14 : 12}
                  strokeDasharray={`${Math.max(len - GAP, 0.5)} ${C}`}
                  strokeDashoffset={-offset}
                  className="transition-[stroke-width]"
                />
              );
              offset += len;
              return el;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[18px] leading-6 font-bold text-qist-ink tabular-nums">{formatDa(shown ? parts[shown] : total)}</span>
          <span className="text-[11px] text-qist-muted">{shown ? t.charts.repaymentParts[shown] : t.donut.center}</span>
        </div>
      </div>
      <ul className="grid w-full grid-cols-3 gap-2">
        {keys.map((k) => (
          <li key={k}>
            <button
              type="button"
              onMouseEnter={() => setActive(k)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(k)}
              onBlur={() => setActive(null)}
              aria-label={`${t.charts.repaymentParts[k]} : ${formatDa(parts[k])} (${share(k)})`}
              className="flex w-full flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 outline-none hover:bg-qist-bg focus-visible:ring-2 focus-visible:ring-qist-primary-ring"
            >
              <span className="flex items-center gap-1 text-[12px] text-qist-muted">
                <span
                  aria-hidden
                  className="flex size-3.5 items-center justify-center rounded-full text-[8px] leading-none font-bold text-white"
                  style={{ background: PART_STYLE[k].color }}
                >
                  {PART_STYLE[k].icon}
                </span>
                {t.charts.repaymentParts[k]}
              </span>
              <span className="text-[14px] font-bold text-qist-ink tabular-nums">{share(k)}</span>
              <span className="text-[11px] text-qist-muted tabular-nums">{formatDa(parts[k])}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// Funnel as progress rows (reference: "Active users" bars). Share of QR created in the tooltip.

export function ProgressRows({ steps }: { steps: { label: string; count: number }[] }) {
  const [active, setActive] = useState<number | null>(null);
  const top = Math.max(steps[0]?.count ?? 0, 1);
  return (
    <ol className="flex flex-col gap-4">
      {steps.map((s, i) => {
        const pct = Math.round((s.count / top) * 100);
        return (
          <li key={s.label} className="relative flex flex-col gap-1.5">
            <span className="flex items-baseline justify-between text-[13px]">
              <span className="text-qist-ink">{s.label}</span>
              <span className="font-semibold text-qist-ink tabular-nums">
                {s.count} <span className="font-normal text-qist-muted">· {pct} %</span>
              </span>
            </span>
            <button
              type="button"
              aria-label={`${s.label} : ${s.count}, ${t.charts.ofCreated(`${pct} %`)}`}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              className="relative h-2 w-full rounded-full bg-(--viz-grid) outline-none focus-visible:ring-2 focus-visible:ring-qist-primary-ring"
            >
              <span
                className="absolute inset-y-0 start-0 rounded-full bg-(--viz-series)"
                style={{ width: s.count ? `${Math.max(pct, 2)}%` : "0%" }}
              />
              <span className="absolute top-0 left-1/2">
                <Tooltip title={s.label} visible={active === i} lines={[{ label: "", value: t.charts.ofCreated(`${pct} %`) }]} />
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
