"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { DailyColumns, Funnel, RepaymentBar } from "@/components/admin/charts";
import { adminCopy } from "@/lib/admin/copy";
import { COMMISSION_RATE } from "@/lib/business";
import { DAILY_WINDOW, type AdminOverview, type LateRow, type RequestRow } from "@/lib/admin/types";
import type { ApiError } from "@/lib/client-side/state";
import { formatDa } from "@/lib/client-side/format";
import { formatLongDate } from "@/lib/client-side/ledger";
import { cn } from "@/lib/utils";

// CEO console: live analytics from Neon + the two human actions the team owns (late-payment
// reminders, client requests). Every figure is defined in lib/server/admin-repo.ts.
const t = adminCopy;
/** Starting value of the editable commission field, from the shared business config (lib/business.ts). */
const DEFAULT_COMMISSION_PCT = Math.round(COMMISSION_RATE * 1000) / 10;

async function call<T>(path: string, init?: { method: string; body: unknown }): Promise<{ ok: true; data: T } | { ok: false; message: string }> {
  try {
    const res = await fetch(`/api/admin/${path}`, {
      method: init?.method ?? "GET",
      headers: init ? { "Content-Type": "application/json" } : undefined,
      body: init ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
    });
    const body = (await res.json().catch(() => null)) as T | ApiError | null;
    return res.ok ? { ok: true, data: body as T } : { ok: false, message: (body as ApiError | null)?.message ?? `Erreur ${res.status}` };
  } catch {
    return { ok: false, message: "Connexion au serveur impossible." };
  }
}

export default function AdminPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [commission, setCommission] = useState(String(DEFAULT_COMMISSION_PCT));

  const load = useCallback(async () => {
    setLoading(true);
    const r = await call<AdminOverview>("overview");
    if (r.ok) {
      setData(r.data);
      setError(null);
    } else setError(r.message);
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load from the API
    void load();
  }, [load]);

  if (!data) {
    return (
      <Shell onRefresh={load} loading={loading}>
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
          {error ? (
            <>
              <p className="text-[15px] text-qist-danger">{error}</p>
              <button type="button" onClick={() => void load()} className="rounded-qist-field border border-qist-line bg-qist-surface px-4 py-2 text-sm font-semibold text-qist-link">
                {t.retry}
              </button>
            </>
          ) : (
            <>
              <span aria-hidden className="size-9 animate-spin rounded-full border-4 border-qist-primary-soft border-t-qist-primary" />
              <p className="text-sm text-qist-muted">{t.loading}</p>
            </>
          )}
        </div>
      </Shell>
    );
  }

  const k = data.kpis;
  const rate = Math.min(Math.max(Number(commission.replace(",", ".")) || 0, 0), 30);
  const created = data.funnel[0]?.count ?? 0;
  const paid = data.funnel.find((s) => s.key === "paid")?.count ?? 0;

  return (
    <Shell onRefresh={load} loading={loading} updatedAt={data.generatedAt}>
      {error ? (
        <p role="alert" className="rounded-qist-field bg-qist-danger-soft px-3 py-2 text-[13px] text-qist-danger">
          {error}
        </p>
      ) : null}

      <section id="overview" aria-label={t.nav.overview} className="grid scroll-mt-24 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={t.kpi.volume} value={formatDa(k.volumeDa)} sub={t.kpi.volumeSub(k.validatedSales)} />
        <Kpi
          label={t.kpi.revenue}
          value={formatDa(Math.round((k.volumeDa * rate) / 100))}
          sub={
            <label className="flex items-center gap-1.5">
              <span>{t.kpi.revenueSub}</span>
              <input
                type="text"
                inputMode="decimal"
                value={commission}
                onChange={(e) => setCommission(e.target.value.replace(/[^\d.,]/g, "").slice(0, 4))}
                aria-label="Commission marchand en %"
                className="w-11 rounded border border-qist-line bg-qist-surface px-1 py-0.5 text-end text-xs font-semibold text-qist-ink outline-none focus:border-qist-primary"
              />
              <span>%</span>
            </label>
          }
        />
        <Kpi label={t.kpi.outstanding} value={formatDa(k.outstandingDa)} sub={t.kpi.outstandingSub} />
        <Kpi
          label={t.kpi.lateRate}
          value={`${k.lateRatePct.toLocaleString("fr-FR")} %`}
          sub={t.kpi.lateRateSub(formatDa(k.lateDa), k.lateCount)}
          tone={k.lateCount ? "critical" : "good"}
        />
        <Kpi label={t.kpi.collected} value={formatDa(k.collectedDa)} sub={t.kpi.collectedSub} />
        <Kpi label={t.kpi.basket} value={formatDa(k.avgBasketDa)} sub={t.kpi.basketSub(k.awaitingDownPayment)} />
        <Kpi label={t.kpi.stores} value={String(k.activeStores)} sub={t.kpi.storesSub(k.partnerStores)} />
        <Kpi label={t.kpi.clients} value={String(k.clients)} sub={t.kpi.clientsSub} />
      </section>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Panel title={t.charts.volume} subtitle={t.charts.volumeSub(DAILY_WINDOW)}>
          <DailyColumns label={t.charts.volume} points={data.daily.map((d) => ({ date: d.date, value: d.volumeDa }))} />
        </Panel>
        <Panel title={t.charts.collected} subtitle={t.charts.collectedSub(DAILY_WINDOW)}>
          <DailyColumns label={t.charts.collected} points={data.daily.map((d) => ({ date: d.date, value: d.collectedDa }))} />
        </Panel>
      </div>

      <div id="risk" className="grid scroll-mt-24 grid-cols-1 gap-3 lg:grid-cols-2">
        <Panel title={t.charts.funnel} subtitle={t.charts.funnelSub(created ? `${Math.round((paid / created) * 100)} %` : "—")}>
          <Funnel steps={data.funnel.map((s) => ({ label: t.charts.funnelSteps[s.key], count: s.count }))} />
        </Panel>
        <Panel title={t.charts.repayment} subtitle={t.charts.repaymentSub}>
          <RepaymentBar parts={data.repayment} />
        </Panel>
      </div>

      <div id="actions" className="grid scroll-mt-24 grid-cols-1 gap-3 xl:grid-cols-[1.6fr_1fr]">
        <Panel title={t.late.title} subtitle={t.late.subtitle}>
          <LateTable rows={data.late} onDone={load} />
        </Panel>
        <Panel title={t.requests.title} subtitle={t.requests.subtitle}>
          <Requests rows={data.requests} onDone={load} />
        </Panel>
      </div>

      <div id="stores" className="scroll-mt-24">
        <Panel title={t.stores.title} subtitle={t.stores.subtitle}>
          <div className="-mx-4 overflow-x-auto px-4">
            <table className="w-full min-w-[560px] text-[13px] tabular-nums">
              <thead>
                <tr className="text-qist-muted">
                  <th className="py-2 text-start font-medium">{t.stores.cols.store}</th>
                  <th className="py-2 text-end font-medium">{t.stores.cols.qr}</th>
                  <th className="py-2 text-end font-medium">{t.stores.cols.sales}</th>
                  <th className="py-2 text-end font-medium">{t.stores.cols.volume}</th>
                  <th className="py-2 text-end font-medium">{t.stores.cols.late}</th>
                </tr>
              </thead>
              <tbody>
                {data.stores.map((s) => (
                  <tr key={s.id} className="border-t border-qist-line">
                    <td className="py-2">
                      <span className="block font-semibold text-qist-ink">{s.name}</span>
                      <span className="block text-xs text-qist-muted">{s.commune}</span>
                    </td>
                    <td className="py-2 text-end">{s.qrCreated}</td>
                    <td className="py-2 text-end">{s.validatedSales}</td>
                    <td className="py-2 text-end font-semibold">{formatDa(s.volumeDa)}</td>
                    <td className={cn("py-2 text-end", s.lateDa ? "font-semibold text-qist-danger" : "text-qist-muted")}>
                      {s.lateDa ? formatDa(s.lateDa) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <div id="payments" className="scroll-mt-24">
        <Panel title={t.payments.title} subtitle={t.payments.subtitle}>
          {data.payments.length === 0 ? (
            <p className="text-[13px] text-qist-muted">{t.payments.empty}</p>
          ) : (
            <div className="-mx-4 overflow-x-auto px-4">
              <table className="w-full min-w-[620px] text-[13px] tabular-nums">
                <thead>
                  <tr className="text-qist-muted">
                    <th className="py-2 text-start font-medium">{t.payments.cols.date}</th>
                    <th className="py-2 text-start font-medium">{t.payments.cols.client}</th>
                    <th className="py-2 text-start font-medium">{t.payments.cols.type}</th>
                    <th className="py-2 text-start font-medium">{t.payments.cols.method}</th>
                    <th className="py-2 text-end font-medium">{t.payments.cols.amount}</th>
                    <th className="py-2 text-end font-medium">{t.payments.cols.status}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.payments.map((p) => (
                    <tr key={p.id} className="border-t border-qist-line">
                      <td className="py-2">
                        {new Date(p.createdAt).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </td>
                      <td className="py-2">{p.clientName}</td>
                      <td className="py-2">{t.payments.kinds[p.kind]}</td>
                      <td className="py-2">
                        {p.method}{" "}
                        <span className="ms-1 rounded-full bg-qist-line/60 px-1.5 py-0.5 text-[10px] font-semibold text-qist-muted">
                          {p.livemode ? t.payments.live : t.payments.test}
                        </span>
                      </td>
                      <td className="py-2 text-end font-semibold">{formatDa(p.amountDa)}</td>
                      <td className="py-2 text-end">
                        <StatusBadge tone={p.status === "paid" ? "good" : p.status === "pending" ? "neutral" : "critical"}>
                          {t.payments.status[p.status]}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>

      <p className="pb-6 text-center text-xs text-qist-muted">{t.noAuth}</p>
    </Shell>
  );
}

function Shell({
  children,
  onRefresh,
  loading,
  updatedAt,
}: {
  children: React.ReactNode;
  onRefresh: () => void;
  loading: boolean;
  updatedAt?: string;
}) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-qist-line bg-qist-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <div className="flex items-baseline gap-2">
            <span className="text-[23px] leading-8 font-semibold text-qist-brand-deep">Qist.</span>
            <span className="text-sm font-semibold text-qist-ink">{t.title}</span>
          </div>
          <nav aria-label="Sections" className="order-last -mx-1 flex w-full gap-1 overflow-x-auto text-[13px] md:order-none md:w-auto">
            {(Object.keys(t.nav) as (keyof typeof t.nav)[]).map((key) => (
              <a key={key} href={`#${key}`} className="rounded-qist-field px-2.5 py-1.5 whitespace-nowrap text-qist-muted hover:bg-qist-primary-soft hover:text-qist-link">
                {t.nav[key]}
              </a>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-3">
            <span className="rounded-full bg-qist-warning-soft px-2.5 py-1 text-[11px] font-semibold text-qist-warning">{t.synthetic}</span>
            {updatedAt ? (
              <span className="hidden text-xs text-qist-muted sm:inline">
                {t.updated(new Date(updatedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }))}
              </span>
            ) : null}
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="flex items-center gap-1.5 rounded-qist-field border border-qist-line bg-qist-surface px-3 py-1.5 text-[13px] font-semibold text-qist-link disabled:opacity-60"
            >
              <RefreshCw size={14} strokeWidth={2.2} className={loading ? "animate-spin" : undefined} />
              {t.refresh}
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto flex max-w-[1200px] flex-col gap-3 px-4 py-5 sm:px-6">{children}</main>
    </>
  );
}

function Kpi({ label, value, sub, tone }: { label: string; value: string; sub: React.ReactNode; tone?: "good" | "critical" }) {
  return (
    <div className="flex flex-col gap-1 rounded-qist-card border border-qist-line bg-qist-surface p-4">
      <span className="flex items-center gap-1.5 text-[13px] leading-[18px] text-qist-muted">
        {tone ? (
          <span
            aria-hidden
            className={cn("flex size-3.5 items-center justify-center rounded-full text-[9px] font-bold text-white", tone === "good" ? "bg-(--viz-good)" : "bg-(--viz-critical)")}
          >
            {tone === "good" ? "✓" : "!"}
          </span>
        ) : null}
        {label}
      </span>
      <span className="text-[26px] leading-[32px] font-semibold text-qist-ink tabular-nums">{value}</span>
      <span className="text-xs leading-[17px] text-qist-muted">{sub}</span>
    </div>
  );
}

function Panel({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-qist-card border border-qist-line bg-qist-surface p-4">
      <header className="flex flex-col gap-0.5">
        <h2 className="text-[17px] leading-[23px] font-semibold text-qist-ink">{title}</h2>
        {subtitle ? <p className="text-xs leading-[17px] text-qist-muted">{subtitle}</p> : null}
      </header>
      {children}
    </section>
  );
}

function StatusBadge({ tone, children }: { tone: "good" | "critical" | "neutral"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2 py-0.5 text-[11px] leading-4 font-semibold",
        tone === "good" && "bg-qist-success-soft text-qist-success",
        tone === "critical" && "bg-qist-danger-soft text-qist-danger",
        tone === "neutral" && "bg-qist-line/60 text-qist-muted",
      )}
    >
      {children}
    </span>
  );
}

function LateTable({ rows, onDone }: { rows: LateRow[]; onDone: () => Promise<void> }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  if (rows.length === 0) return <p className="text-[13px] text-qist-muted">{t.late.empty}</p>;

  async function remind(id: string) {
    setBusy(id);
    setMessage(null);
    const r = await call<{ sent: true }>("reminders", { method: "POST", body: { installmentId: id } });
    if (!r.ok) setMessage(r.message);
    await onDone();
    setBusy(null);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="-mx-4 overflow-x-auto px-4">
        <table className="w-full min-w-[560px] text-[13px] tabular-nums">
          <thead>
            <tr className="text-qist-muted">
              <th className="py-2 text-start font-medium">{t.late.cols.client}</th>
              <th className="py-2 text-start font-medium">{t.late.cols.store}</th>
              <th className="py-2 text-end font-medium">{t.late.cols.amount}</th>
              <th className="py-2 text-end font-medium">{t.late.cols.due}</th>
              <th className="py-2 text-end font-medium">{t.late.cols.action}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.installmentId} className="border-t border-qist-line">
                <td className="py-2 font-semibold">{r.clientName}</td>
                <td className="py-2">
                  <span className="block">{r.storeName}</span>
                  <span className="block text-xs text-qist-muted">{r.product}</span>
                </td>
                <td className="py-2 text-end font-semibold">{formatDa(r.amountDa)}</td>
                <td className="py-2 text-end">
                  <span className="block">{formatLongDate(r.dueDate)}</span>
                  <span className="block text-xs font-semibold text-qist-danger">{t.late.daysLate(r.daysLate)}</span>
                </td>
                <td className="py-2 text-end">
                  {r.remindedToday ? (
                    <StatusBadge tone="good">{t.late.reminded}</StatusBadge>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void remind(r.installmentId)}
                      disabled={busy !== null}
                      className="rounded-qist-field bg-qist-primary px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white disabled:opacity-60"
                    >
                      {busy === r.installmentId ? t.late.sending : t.late.remind}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {message ? <p role="alert" className="text-xs text-qist-danger">{message}</p> : null}
    </div>
  );
}

function Requests({ rows, onDone }: { rows: RequestRow[]; onDone: () => Promise<void> }) {
  const [busy, setBusy] = useState<number | null>(null);
  if (rows.length === 0) return <p className="text-[13px] text-qist-muted">{t.requests.empty}</p>;

  async function toggle(r: RequestRow) {
    setBusy(r.id);
    await call(`requests/${r.id}`, { method: "PATCH", body: { status: r.status === "ouverte" ? "traitée" : "ouverte" } });
    await onDone();
    setBusy(null);
  }

  return (
    <ul className="flex flex-col">
      {rows.map((r) => (
        <li key={r.id} className="flex items-center justify-between gap-3 border-t border-qist-line py-2.5 first:border-t-0 first:pt-0">
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold text-qist-ink">{t.requests.kinds[r.kind]}</span>
            <span className="block text-xs text-qist-muted">
              {r.clientName} · {new Date(r.createdAt).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-2">
            <StatusBadge tone={r.status === "ouverte" ? "critical" : "good"}>{r.status === "ouverte" ? t.requests.open : t.requests.done}</StatusBadge>
            <button
              type="button"
              onClick={() => void toggle(r)}
              disabled={busy !== null}
              className="rounded-qist-field border border-qist-line px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-qist-link disabled:opacity-60"
            >
              {r.status === "ouverte" ? t.requests.markDone : t.requests.reopen}
            </button>
          </span>
        </li>
      ))}
    </ul>
  );
}
