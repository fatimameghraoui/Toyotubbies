"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Search, ShoppingBag } from "lucide-react";
import { CaisseHeader } from "@/components/caisse/caisse-shell";
import { Chip } from "@/components/client-side/form";
import { QButton, QButtonLink } from "@/components/client-side/q-button";
import { Screen } from "@/components/client-side/screen";
import { caisseApi } from "@/lib/caisse/api";
import type { Product, StoreInfo } from "@/lib/caisse/types";
import { copy } from "@/lib/client-side/copy";
import { formatDa } from "@/lib/client-side/format";
import { cn } from "@/lib/utils";

// Cashier home: the store catalogue (before Figma M01). Tap a product to sell it, the pencil to edit.
const t = copy.caisse.products;

export default function CaisseProductsPage() {
  const [store, setStore] = useState<StoreInfo | null>(null);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);

  async function load() {
    setError(null);
    const r = await caisseApi<{ store: StoreInfo; products: Product[] }>("products");
    if (r.ok) {
      setStore(r.data.store);
      setProducts(r.data.products);
    } else setError(r.message);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial load from the API
    void load();
  }, []);

  const categories = useMemo(
    () => Array.from(new Set((products ?? []).filter((p) => p.active).map((p) => p.category))).sort((a, b) => a.localeCompare(b, "fr")),
    [products],
  );

  const q = query.trim().toLowerCase();
  const matches = (p: Product) =>
    (!category || p.category === category) && (!q || `${p.name} ${p.category}`.toLowerCase().includes(q));
  const active = (products ?? []).filter((p) => p.active && matches(p));
  const archived = (products ?? []).filter((p) => !p.active && matches(p));

  return (
    <Screen>
      <CaisseHeader />
      <main className="flex w-full flex-1 flex-col gap-3 px-5 pt-2 pb-5">
        <div className="flex flex-col gap-1">
          <p className="text-xs leading-4 font-semibold tracking-wide text-qist-eyebrow">
            {store ? copy.caisse.eyebrow(store.name.toUpperCase()) : " "}
          </p>
          <div className="flex items-end justify-between gap-3">
            <h1 className="text-[28px] leading-[34px] font-semibold text-qist-ink">{t.title}</h1>
            <QButtonLink href="/caisse/produits/nouveau" size="compact" className="h-10 w-auto shrink-0 gap-1.5 px-3.5 text-sm">
              <Plus size={17} strokeWidth={2.4} />
              {t.add}
            </QButtonLink>
          </div>
          <p className="text-[13px] leading-[18px] text-qist-muted">{t.subtitle}</p>
        </div>

        <label className="flex h-11 w-full items-center gap-2.5 rounded-qist-field border border-qist-line bg-qist-surface px-3 focus-within:border-qist-primary">
          <Search size={17} strokeWidth={2.2} className="shrink-0 text-qist-muted" />
          <span className="sr-only">{t.search}</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search}
            className="min-w-0 flex-1 bg-transparent text-sm text-qist-ink outline-none placeholder:text-qist-muted"
          />
        </label>

        {categories.length > 1 ? (
          <div className="-mx-5 flex gap-1.5 overflow-x-auto px-5 pb-0.5 [scrollbar-width:none]">
            <Chip size="sm" label={t.all} selected={!category} onClick={() => setCategory(null)} />
            {categories.map((c) => (
              <Chip key={c} size="sm" label={c} selected={category === c} onClick={() => setCategory(c)} />
            ))}
          </div>
        ) : null}

        {error ? (
          <div role="alert" className="flex flex-col items-start gap-2 rounded-qist-card bg-qist-danger-soft p-3.5">
            <p className="text-sm leading-[19px] text-qist-danger">{error}</p>
            <QButton variant="outline" size="sm" className="w-auto px-4" onClick={() => void load()}>
              Réessayer
            </QButton>
          </div>
        ) : products === null ? (
          <div className="flex flex-col gap-2" aria-busy>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-[66px] animate-pulse rounded-qist-card bg-qist-primary-soft/60" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <p className="rounded-qist-card border border-qist-line bg-qist-surface p-4 text-sm text-qist-muted">{t.empty}</p>
        ) : active.length === 0 && archived.length === 0 ? (
          <p className="rounded-qist-card border border-qist-line bg-qist-surface p-4 text-sm text-qist-muted">{t.noMatch}</p>
        ) : (
          <>
            <ProductList products={active} />
            {archived.length ? (
              <>
                <h2 className="pt-2 text-sm leading-[19px] font-semibold text-qist-muted">{t.archived}</h2>
                <ProductList products={archived} />
              </>
            ) : null}
          </>
        )}
      </main>
    </Screen>
  );
}

function ProductList({ products }: { products: Product[] }) {
  return (
    <ul className="flex w-full flex-col gap-2">
      {products.map((p) => {
        const sellable = p.active && p.stock > 0;
        return (
          <li
            key={p.id}
            className={cn(
              "flex items-center rounded-qist-card border border-qist-line bg-qist-surface",
              !p.active && "opacity-60",
            )}
          >
            {sellable ? (
              <Link
                href={`/caisse/vente?produit=${encodeURIComponent(p.id)}`}
                aria-label={t.sell(p.name)}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-s-qist-card p-3 focus-visible:ring-3 focus-visible:ring-qist-primary-ring focus-visible:outline-none"
              >
                <ProductRow product={p} />
              </Link>
            ) : (
              <div className="flex min-w-0 flex-1 items-center gap-3 p-3">
                <ProductRow product={p} />
              </div>
            )}
            <Link
              href={`/caisse/produits/${encodeURIComponent(p.id)}`}
              aria-label={t.edit(p.name)}
              className="me-2 flex size-10 shrink-0 items-center justify-center rounded-qist-field text-qist-muted hover:bg-qist-primary-soft hover:text-qist-link focus-visible:ring-3 focus-visible:ring-qist-primary-ring"
            >
              <Pencil size={17} strokeWidth={2} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ProductRow({ product: p }: { product: Product }) {
  return (
    <>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-qist-primary-soft text-qist-primary">
        <ShoppingBag size={18} strokeWidth={2} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[15px] leading-[21px] font-semibold text-qist-ink">{p.name}</span>
        <span className={cn("truncate text-xs leading-[17px]", p.stock > 0 ? "text-qist-muted" : "font-semibold text-qist-danger")}>
          {p.category} · {t.stock(p.stock)}
        </span>
      </span>
      <span className="shrink-0 text-[15px] leading-[21px] font-semibold whitespace-nowrap text-qist-ink">{formatDa(p.priceDa)}</span>
    </>
  );
}
