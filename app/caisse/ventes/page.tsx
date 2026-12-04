"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CaisseHeader } from "@/components/caisse/caisse-shell";
import { Screen } from "@/components/client-side/screen";
import { caisseApi } from "@/lib/caisse/api";
import type { SaleStatus, SaleView, StoreInfo } from "@/lib/caisse/types";
import { copy } from "@/lib/client-side/copy";
import { formatDa } from "@/lib/client-side/format";
import { cn } from "@/lib/utils";

// Sales history of the store, newest first. Each row reopens its QR / status screen.
const t = copy.caisse.sales;

const BADGE: Record<SaleStatus, string> = {
  pending: "bg-qist-primary-soft text-qist-link",
  opened: "bg-qist-warning-soft text-qist-warning",
  accepted: "bg-qist-warning-soft text-qist-warning",
  paid: "bg-qist-success-soft text-qist-success",
  canceled: "bg-qist-line/60 text-qist-muted",
  expired: "bg-qist-line/60 text-qist-muted",
};

export default function SalesPage() {
  const [store, setStore] = useState<StoreInfo | null>(null);
  const [sales, setSales] = useState<SaleView[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void caisseApi<{ store: StoreInfo; sales: SaleView[] }>("sales").then((r) => {
      if (cancelled) return;
      if (r.ok) {
        setStore(r.data.store);
        setSales(r.data.sales);
      } else setError(r.message);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Screen>
      <CaisseHeader />
      <main className="flex w-full flex-1 flex-col gap-3 px-5 pt-2 pb-5">
        <div className="flex flex-col gap-1">
          <p className="text-xs leading-4 font-semibold tracking-wide text-qist-eyebrow">
            {store ? copy.caisse.eyebrow(store.name.toUpperCase()) : " "}
          </p>
          <h1 className="text-[28px] leading-[34px] font-semibold text-qist-ink">{t.title}</h1>
          <p className="text-[13px] leading-[18px] text-qist-muted">{t.subtitle}</p>
        </div>

        {error ? (
          <p role="alert" className="rounded-qist-card bg-qist-danger-soft p-3.5 text-sm text-qist-danger">
            {error}
          </p>
        ) : sales === null ? (
          <div className="flex flex-col gap-2" aria-busy>
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[66px] animate-pulse rounded-qist-card bg-qist-primary-soft/60" />
            ))}
          </div>
        ) : sales.length === 0 ? (
          <p className="rounded-qist-card border border-qist-line bg-qist-surface p-4 text-sm text-qist-muted">{t.empty}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {sales.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/caisse/vente/${s.id}`}
                  className="flex items-center gap-3 rounded-qist-card border border-qist-line bg-qist-surface p-3 focus-visible:ring-3 focus-visible:ring-qist-primary-ring"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[15px] leading-[21px] font-semibold text-qist-ink">{s.productName}</span>
                    <span className="truncate text-xs leading-[17px] text-qist-muted">
                      {s.id} · {new Date(s.createdAt).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      {s.months ? ` · ${s.months} mois` : ""}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-sm font-semibold text-qist-ink">{formatDa(s.priceDa)}</span>
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] leading-4 font-semibold", BADGE[s.status])}>{t.status[s.status]}</span>
                  </span>
                  <ChevronRight size={16} className="shrink-0 text-qist-muted" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </Screen>
  );
}
