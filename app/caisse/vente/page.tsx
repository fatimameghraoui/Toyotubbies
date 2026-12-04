"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Package } from "lucide-react";
import { CaisseHeader } from "@/components/caisse/caisse-shell";
import { QButton } from "@/components/client-side/q-button";
import { BottomActions, Divider, Screen } from "@/components/client-side/screen";
import { caisseApi } from "@/lib/caisse/api";
import { PRICE_MIN_DA, downPaymentDa, monthlyDa, type Product, type SaleView, type StoreInfo } from "@/lib/caisse/types";
import { copy } from "@/lib/client-side/copy";
import { formatDa } from "@/lib/client-side/format";
import { cn } from "@/lib/utils";

// Figma M01 · Saisir le produit. Prefilled from the catalogue (?produit=<id>), or a free sale; the
// cashier may still adjust name/price (size, discount). "Continuer" opens the sale -> M04 (QR).
const t = copy.caisse.sale;

export default function NewSalePage() {
  return (
    <Suspense fallback={null}>
      <NewSale />
    </Suspense>
  );
}

function NewSale() {
  const router = useRouter();
  const params = useSearchParams();
  const productId = params.get("produit");
  const [store, setStore] = useState<StoreInfo | null>(null);
  const [name, setName] = useState(params.get("nom") ?? "");
  const [price, setPrice] = useState(params.get("prix") ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void caisseApi<{ store: StoreInfo; products: Product[] }>("products").then((r) => {
      if (cancelled) return;
      if (!r.ok) return setError(r.message);
      setStore(r.data.store);
      const p = productId ? r.data.products.find((x) => x.id === productId) : null;
      // URL values (coming back from "Modifier l'offre") win over the catalogue.
      if (p) {
        setName((n) => n || p.name);
        setPrice((v) => v || String(p.priceDa));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [productId]);

  const priceDa = Number(price.replace(/\D/g, ""));
  const max = store?.maxBasketDa ?? Infinity;
  const valid = name.trim().length >= 2 && priceDa >= PRICE_MIN_DA && priceDa <= max;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    const r = await caisseApi<SaleView>("sales", {
      method: "POST",
      body: { productId: productId ?? undefined, productName: name.trim(), priceDa },
    });
    if (r.ok) router.push(`/caisse/vente/${r.data.id}`);
    else {
      setError(r.message);
      setBusy(false);
    }
  }

  return (
    <Screen>
      <CaisseHeader />
      <form onSubmit={submit} className="flex flex-1 flex-col">
        <main className="flex w-full flex-1 flex-col gap-4 px-5 pt-2 pb-5">
          <div className="flex flex-col gap-1.5">
            <p className="text-xs leading-4 font-semibold tracking-wide text-qist-eyebrow">
              {store ? copy.caisse.eyebrow(store.name.toUpperCase()) : " "}
            </p>
            <h1 className="text-[28px] leading-[34px] font-semibold text-qist-ink">{t.title}</h1>
            <p className="text-sm leading-[19px] text-qist-muted">{t.subtitle}</p>
          </div>

          {!productId ? (
            <Link href="/caisse" className="flex items-center gap-2 self-start text-sm font-semibold text-qist-link">
              <Package size={16} strokeWidth={2.2} />
              {t.chooseProduct}
            </Link>
          ) : null}

          <div className="flex flex-col gap-2">
            <label htmlFor="s-name" className="text-sm leading-[19px] font-semibold text-qist-ink">
              {t.name}
            </label>
            <input
              id="s-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Veste en denim"
              maxLength={80}
              className="h-[52px] w-full rounded-qist-field border border-qist-line bg-qist-surface px-4 text-base text-qist-ink outline-none placeholder:text-qist-muted focus:border-qist-primary"
            />
            <p className="text-xs leading-4 text-qist-muted">{t.nameHint}</p>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="s-price" className="text-sm leading-[19px] font-semibold text-qist-ink">
              {t.price}
            </label>
            <div className="flex h-[52px] items-center gap-2 rounded-qist-field border border-qist-line bg-qist-surface px-4 focus-within:border-qist-primary">
              <input
                id="s-price"
                inputMode="numeric"
                dir="ltr"
                value={price ? priceDa.toLocaleString("fr-FR") : ""}
                onChange={(e) => setPrice(e.target.value.replace(/\D/g, "").slice(0, 7))}
                placeholder="8 000"
                className="min-w-0 flex-1 bg-transparent text-base text-qist-ink outline-none placeholder:text-qist-muted"
              />
              <span className="text-sm font-semibold text-qist-ink">DA</span>
            </div>
            {store && priceDa > max ? (
              <p className="text-xs leading-4 font-semibold text-qist-primary">{copy.caisse.form.maxBasket(formatDa(max))}</p>
            ) : null}
          </div>

          <section className="flex flex-col gap-3 rounded-qist-card border border-qist-line bg-qist-surface p-4">
            <h2 className="text-[19px] leading-[25px] font-semibold text-qist-ink">{t.recap}</h2>
            <dl className="flex flex-col gap-2.5 text-sm leading-[19px]">
              <Row label={t.store} value={store?.name ?? "…"} />
              <Row label={t.downPayment} value={priceDa ? formatDa(downPaymentDa(priceDa)) : "—"} />
              <Divider />
              {[3, 4, 5].map((m) => (
                <Row key={m} label={t.monthly(m)} value={priceDa ? t.perMonth(formatDa(monthlyDa(priceDa, m))) : "—"} muted />
              ))}
            </dl>
          </section>

          <p className="rounded-qist-card bg-qist-primary-soft p-3.5 text-[13px] leading-[18px] text-qist-ink">{t.info}</p>

          {error ? (
            <p role="alert" className="rounded-qist-field bg-qist-danger-soft px-3 py-2 text-[13px] leading-[18px] text-qist-danger">
              {error}
            </p>
          ) : null}
        </main>

        <BottomActions className="items-center gap-1.5">
          <QButton type="submit" disabled={!valid || busy}>
            {busy ? t.creating : t.submit}
          </QButton>
          <p className="text-xs leading-[17px] text-qist-muted">{t.step}</p>
        </BottomActions>
      </form>
    </Screen>
  );
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-qist-muted">{label}</dt>
      <dd className={cn("text-end whitespace-nowrap", muted ? "font-medium text-qist-ink" : "font-semibold text-qist-ink")}>{value}</dd>
    </div>
  );
}
