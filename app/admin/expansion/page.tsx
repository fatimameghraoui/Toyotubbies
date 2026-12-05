"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Download, MapPin, Navigation, Store, Target, TrendingUp, Users } from "lucide-react";
import { Card, PageHeader, StatCard } from "@/components/admin/admin-shell";
import { adminCopy } from "@/lib/admin/copy";
import { formatDa, formatNumber } from "@/lib/client-side/format";
import { MAP_COLORS } from "@/lib/expansion/map-colors";
import {
  ASSUMPTION_BOUNDS,
  EXPANSION_CATEGORIES,
  type ExpansionAssumptions,
  type ExpansionResult,
  type Opportunity,
} from "@/lib/expansion/types";
import type { ApiError } from "@/lib/client-side/state";
import type { StoreCategory } from "@/lib/mock/stores";
import { COMMISSION_RATE, PARTNERSHIP_MONTHS, PLANS_PER_CLIENT_MONTH, VISIT_COST_DA } from "@/lib/business";
import { cn } from "@/lib/utils";

// Merchant expansion engine (docs/admin-expansion-engine.md §10): where should Qist sign its next partner?
// Deterministic geospatial model, NOT AI: the ranking is exact maths over our own data, every figure is
// explainable, and the admin acts on it (field route, CSV for the sales team). Assumptions are editable
// and re-rank the list live; nothing is written to the database from this page.
const t = adminCopy.expansion;

const ExpansionMap = dynamic(() => import("@/components/admin/expansion-map"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse rounded-qist-card bg-qist-bg" />,
});

const DEFAULTS: ExpansionAssumptions = {
  commissionPct: Math.round(COMMISSION_RATE * 1000) / 10,
  partnershipMonths: PARTNERSHIP_MONTHS,
  visitCostDa: VISIT_COST_DA,
  plansPerClientMonth: PLANS_PER_CLIENT_MONTH,
};
const FIELDS = Object.keys(DEFAULTS) as (keyof ExpansionAssumptions)[];
type Inputs = Record<keyof ExpansionAssumptions, string>;
const toInputs = (a: ExpansionAssumptions): Inputs =>
  Object.fromEntries(FIELDS.map((k) => [k, String(a[k]).replace(".", ",")])) as Inputs;

const catLabel = (c: string) => t.categories[c as StoreCategory] ?? c;

function downloadCsv(rows: Opportunity[]) {
  const header = [
    "rang",
    "categorie",
    "zone",
    "lat",
    "lng",
    "potentiel_da_mois",
    "clients_non_servis_1km",
    "partenaires_1km",
    "partenaire_plus_proche_m",
    "cout_signature_da",
    "panier_moyen_da",
  ];
  const lines = rows.map((o) =>
    [o.rank, o.category, o.zone, o.lat, o.lng, o.expectedDa, o.unservedClients1km, o.partners1km, o.nearestPartnerM ?? "", o.acqCostDa, o.basketDa]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(";"),
  );
  // BOM so Excel (fr-DZ) opens accents correctly; ";" separator for French locales.
  const blob = new Blob([`﻿${header.join(";")}\n${lines.join("\n")}\n`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `qist-opportunites-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ExpansionPage() {
  const [category, setCategory] = useState<StoreCategory | null>(null);
  const [inputs, setInputs] = useState<Inputs>(toInputs(DEFAULTS));
  const [data, setData] = useState<ExpansionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (category) p.set("category", category);
    for (const k of FIELDS) if (inputs[k].trim()) p.set(k, inputs[k].replace(",", "."));
    return p.toString();
  }, [category, inputs]);

  const load = useCallback(async (q: string) => {
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/expansion?${q}`, { cache: "no-store", signal: ctrl.signal });
      const body = (await res.json().catch(() => null)) as ExpansionResult | ApiError | null;
      if (res.ok) {
        setData(body as ExpansionResult);
        setError(null);
      } else setError((body as ApiError | null)?.message ?? `Erreur ${res.status}`);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError("Connexion au serveur impossible.");
    }
    if (!ctrl.signal.aborted) setLoading(false);
  }, []);

  // Debounced so typing "12" in a field triggers one request, not two.
  useEffect(() => {
    const id = setTimeout(() => void load(query), 300);
    return () => clearTimeout(id);
  }, [load, query]);

  const keyOf = (o: Opportunity) => `${o.category}|${o.cellId}`;
  const selected = data?.opportunities.find((o) => keyOf(o) === selectedKey) ?? null;
  const zones = data ? new Set(data.partners.map((p) => p.commune)).size : 0;
  const a = data?.assumptions ?? DEFAULTS;

  return (
    <>
      <PageHeader title={t.title} badge={t.badge} updatedAt={data?.generatedAt} onRefresh={() => void load(query)} loading={loading} />

      <Card>
        <p className="text-[14px] leading-[21px] text-qist-ink">{t.intro}</p>
        <p className="text-[13px] leading-[19px] text-qist-muted">{t.whyNoAi}</p>
      </Card>

      {error ? (
        <p role="alert" className="rounded-qist-field bg-qist-danger-soft px-3 py-2 text-[13px] text-qist-danger">
          {error}
        </p>
      ) : null}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Target} tone="primary" label={t.kpi.opportunities} value={data ? String(data.distinctOpportunities) : "…"} sub={data ? t.kpi.opportunitiesSub(data.positiveCells) : undefined} />
        <StatCard icon={TrendingUp} tone="deep" label={t.kpi.potential} value={data ? formatDa(data.totalExpectedDa) : "…"} sub={t.kpi.potentialSub} />
        <StatCard icon={Store} tone="warning" label={t.kpi.partners} value={data ? String(data.partners.length) : "…"} sub={data ? t.kpi.partnersSub(zones) : undefined} />
        <StatCard icon={Users} tone="success" label={t.kpi.clients} value={data ? String(data.clients) : "…"} sub={t.kpi.clientsSub} />
      </section>

      <div role="group" aria-label="Catégorie" className="flex flex-wrap gap-2">
        {[null, ...EXPANSION_CATEGORIES].map((c) => (
          <button
            key={c ?? "all"}
            type="button"
            aria-pressed={category === c}
            onClick={() => {
              setCategory(c);
              setSelectedKey(null);
            }}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-[13px] font-semibold shadow-sm transition-colors",
              category === c ? "bg-qist-primary text-white" : "bg-qist-surface text-qist-ink hover:bg-qist-primary-soft",
            )}
          >
            {c ? catLabel(c) : t.all}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.7fr_1fr]">
        <Card title={t.map.title} className="p-3 sm:p-5">
          <div className="relative h-[420px] overflow-hidden rounded-qist-card sm:h-[520px]">
            {data ? (
              <ExpansionMap
                heat={data.heat}
                cellM={data.cellM}
                partners={data.partners}
                opportunities={data.opportunities}
                category={data.category}
                selected={selected}
                onSelect={(o) => setSelectedKey(keyOf(o))}
              />
            ) : (
              <div className="flex size-full items-center justify-center rounded-qist-card bg-qist-bg text-sm text-qist-muted">{t.loading}</div>
            )}
          </div>
          <MapLegend />
        </Card>

        <div className="flex flex-col gap-4">
          <Card title={t.assumptions.title} subtitle={t.assumptions.subtitle}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-1">
              {FIELDS.map((k) => (
                <label key={k} className="flex items-center justify-between gap-3 text-[13px] text-qist-ink">
                  <span>{t.assumptions[k]}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={inputs[k]}
                    onChange={(e) => setInputs((s) => ({ ...s, [k]: e.target.value.replace(/[^\d.,]/g, "").slice(0, 7) }))}
                    onBlur={() => data && setInputs((s) => ({ ...s, [k]: String(data.assumptions[k]).replace(".", ",") }))}
                    aria-describedby={`${k}-range`}
                    className="w-24 rounded-qist-field border border-qist-line bg-qist-surface px-2 py-1.5 text-end font-semibold tabular-nums outline-none focus:border-qist-primary"
                  />
                  <span id={`${k}-range`} className="sr-only">
                    {ASSUMPTION_BOUNDS[k].min} – {ASSUMPTION_BOUNDS[k].max}
                  </span>
                </label>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setInputs(toInputs(DEFAULTS))}
              className="self-start rounded-full border border-qist-line px-3 py-1.5 text-xs font-semibold text-qist-link"
            >
              {t.assumptions.reset}
            </button>
          </Card>

          <Card title={t.how.title}>
            <p className="rounded-qist-field bg-qist-bg px-3 py-2 text-[13px] leading-[19px] font-semibold text-qist-ink">{t.how.formula}</p>
            <ul className="flex list-disc flex-col gap-1.5 ps-4 text-[13px] leading-[19px] text-qist-muted">
              <li>{t.how.demand}</li>
              <li>{t.how.cost}</li>
              <li>{t.how.nms}</li>
            </ul>
            <p className="text-xs text-qist-muted">
              {data?.scoredAt
                ? t.how.grid(new Date(data.scoredAt).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))
                : t.how.neverScored}
            </p>
          </Card>
        </div>
      </div>

      <Card
        title={t.list.title}
        subtitle={t.list.subtitle}
        action={
          data?.opportunities.length ? (
            <button
              type="button"
              onClick={() => downloadCsv(data.opportunities)}
              className="flex shrink-0 items-center gap-1.5 rounded-full bg-qist-primary px-3.5 py-1.5 text-[13px] font-semibold text-white"
            >
              <Download size={14} strokeWidth={2.4} aria-hidden />
              {t.list.export}
            </button>
          ) : null
        }
      >
        {!data ? (
          <p className="text-[13px] text-qist-muted">{t.loading}</p>
        ) : data.opportunities.length === 0 ? (
          <p className="text-[13px] text-qist-muted">{t.list.empty}</p>
        ) : (
          <ol className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {data.opportunities.map((o) => (
              <li key={keyOf(o)}>
                <OpportunityCard o={o} months={a.partnershipMonths} selected={selectedKey === keyOf(o)} onSelect={() => setSelectedKey(keyOf(o))} />
              </li>
            ))}
          </ol>
        )}
      </Card>

      <p className="pb-4 text-center text-xs text-qist-muted">{adminCopy.noAuth}</p>
    </>
  );
}

function OpportunityCard({ o, months, selected, onSelect }: { o: Opportunity; months: number; selected: boolean; onSelect: () => void }) {
  const route = `https://www.openstreetmap.org/?mlat=${o.lat}&mlon=${o.lng}#map=17/${o.lat}/${o.lng}`;
  return (
    <article
      className={cn(
        "flex h-full flex-col gap-3 rounded-qist-card border p-4 transition-colors",
        selected ? "border-qist-primary bg-qist-primary-soft/40" : "border-qist-line bg-qist-surface",
      )}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-[13px] font-bold text-white"
            style={{ background: MAP_COLORS.opportunity }}
          >
            {o.rank}
          </span>
          <div>
            <h3 className="text-[15px] leading-5 font-semibold text-qist-ink">{catLabel(o.category)}</h3>
            <p className="flex items-center gap-1 text-xs text-qist-muted">
              <MapPin size={12} aria-hidden /> {o.zone} · {o.lat.toFixed(4)}, {o.lng.toFixed(4)}
            </p>
          </div>
        </div>
        <p className="text-end">
          <span className="block text-[18px] leading-6 font-bold text-qist-success tabular-nums">+{formatNumber(o.expectedDa)}</span>
          <span className="text-[11px] text-qist-muted">{t.list.perMonth}</span>
        </p>
      </header>
      <ul className="flex flex-col gap-1 border-t border-qist-line pt-3 text-[13px] leading-[19px] text-qist-ink">
        <li>{t.list.unserved(o.unservedClients1km, catLabel(o.category))}</li>
        <li>{t.list.partners(o.partners1km, o.nearestPartnerM)}</li>
        <li className="text-qist-muted">{t.list.cost(formatDa(o.acqCostDa), formatDa(Math.round(o.acqCostDa / months)), months)}</li>
        <li className="text-qist-muted">{t.list.basket(formatDa(o.basketDa))}</li>
      </ul>
      <div className="mt-auto flex flex-wrap gap-2">
        <button type="button" onClick={onSelect} className="rounded-full border border-qist-line px-3 py-1.5 text-xs font-semibold text-qist-link">
          {t.list.select}
        </button>
        <a
          href={route}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 rounded-full border border-qist-line px-3 py-1.5 text-xs font-semibold text-qist-link"
        >
          <Navigation size={12} aria-hidden /> {t.list.route}
        </a>
      </div>
    </article>
  );
}

function MapLegend() {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-qist-muted">
      <li className="flex items-center gap-2">
        <span aria-hidden className="flex">
          {MAP_COLORS.ramp.map((c) => (
            <span key={c} className="h-3 w-4" style={{ background: c, opacity: 0.7 }} />
          ))}
        </span>
        {t.map.legendHeat}
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="size-3 rounded-full border-2 border-white shadow" style={{ background: MAP_COLORS.partner }} />
        {t.map.legendPartner}
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden className="flex size-4 items-center justify-center rounded-full text-[9px] font-bold text-white" style={{ background: MAP_COLORS.opportunity }}>
          1
        </span>
        {t.map.legendOpportunity}
      </li>
      <li className="ms-auto">{t.map.attributionNote}</li>
    </ul>
  );
}
