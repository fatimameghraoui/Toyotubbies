"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { PageHeader } from "@/components/client-side/headers";
import { QButton } from "@/components/client-side/q-button";
import { BottomActions, Screen } from "@/components/client-side/screen";
import { caisseApi } from "@/lib/caisse/api";
import { PRICE_MIN_DA, type Product, type StoreInfo } from "@/lib/caisse/types";
import { copy } from "@/lib/client-side/copy";
import { formatDa } from "@/lib/client-side/format";
import { cn } from "@/lib/utils";

const t = copy.caisse.form;

const field =
  "h-12 w-full rounded-qist-field border border-qist-line bg-qist-surface px-3.5 text-[15px] leading-5 text-qist-ink outline-none placeholder:text-qist-muted focus:border-qist-primary";
const labelCls = "text-sm leading-[19px] font-semibold text-qist-ink";

/** Add (productId undefined) or edit a catalogue product. */
export function ProductForm({ productId }: { productId?: string }) {
  const router = useRouter();
  const editing = Boolean(productId);
  const [store, setStore] = useState<StoreInfo | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(!editing);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("1");
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void caisseApi<{ store: StoreInfo; products: Product[] }>("products").then((r) => {
      if (cancelled) return;
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setStore(r.data.store);
      setCategories(Array.from(new Set(r.data.products.map((p) => p.category))));
      if (productId) {
        const p = r.data.products.find((x) => x.id === productId);
        if (!p) {
          setError("Produit introuvable.");
          return;
        }
        setName(p.name);
        setCategory(p.category);
        setPrice(String(p.priceDa));
        setStock(String(p.stock));
        setActive(p.active);
        setLoaded(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [productId]);

  const priceDa = Number(price.replace(/\D/g, ""));
  const max = store?.maxBasketDa ?? Infinity;
  const valid =
    name.trim().length >= 2 && category.trim().length >= 2 && priceDa >= PRICE_MIN_DA && priceDa <= max && /^\d+$/.test(stock);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    setError(null);
    const body = { name: name.trim(), category: category.trim(), priceDa, stock: Number(stock), ...(editing ? { active } : {}) };
    const r = editing
      ? await caisseApi<Product>(`products/${encodeURIComponent(productId!)}`, { method: "PATCH", body })
      : await caisseApi<Product>("products", { method: "POST", body });
    if (r.ok) router.push("/caisse");
    else {
      setError(r.message);
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSaving(true);
    const r = await caisseApi<{ deleted: true }>(`products/${encodeURIComponent(productId!)}`, { method: "DELETE" });
    if (r.ok) router.push("/caisse");
    else {
      setError(r.message);
      setSaving(false);
    }
  }

  return (
    <Screen>
      <PageHeader title={editing ? t.editTitle : t.newTitle} backHref="/caisse" />
      <form onSubmit={save} className="flex flex-1 flex-col">
        <main className="flex w-full flex-1 flex-col gap-4 px-5 pt-2 pb-5" aria-busy={!loaded}>
          <div className="flex flex-col gap-2">
            <label htmlFor="p-name" className={labelCls}>
              {t.name}
            </label>
            <input id="p-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t.namePlaceholder} maxLength={80} className={field} disabled={!loaded} />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="p-category" className={labelCls}>
              {t.category}
            </label>
            <input
              id="p-category"
              list="p-categories"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder={t.categoryPlaceholder}
              maxLength={40}
              className={field}
              disabled={!loaded}
            />
            <datalist id="p-categories">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div className="flex gap-3">
            <div className="flex min-w-0 flex-[1.6] flex-col gap-2">
              <label htmlFor="p-price" className={labelCls}>
                {t.price}
              </label>
              <div className="flex h-12 items-center gap-2 rounded-qist-field border border-qist-line bg-qist-surface px-3.5 focus-within:border-qist-primary">
                <input
                  id="p-price"
                  inputMode="numeric"
                  value={price ? Number(price.replace(/\D/g, "")).toLocaleString("fr-FR") : ""}
                  onChange={(e) => setPrice(e.target.value.replace(/\D/g, "").slice(0, 7))}
                  placeholder="8 000"
                  dir="ltr"
                  className="min-w-0 flex-1 bg-transparent text-[15px] text-qist-ink outline-none placeholder:text-qist-muted"
                  disabled={!loaded}
                />
                <span className="text-sm font-semibold text-qist-ink">DA</span>
              </div>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <label htmlFor="p-stock" className={labelCls}>
                {t.stock}
              </label>
              <input
                id="p-stock"
                inputMode="numeric"
                value={stock}
                onChange={(e) => setStock(e.target.value.replace(/\D/g, "").slice(0, 5))}
                className={field}
                disabled={!loaded}
              />
            </div>
          </div>
          {store ? (
            <p className={cn("-mt-2 text-xs leading-[17px]", priceDa > max ? "font-semibold text-qist-primary" : "text-qist-muted")}>
              {t.maxBasket(formatDa(store.maxBasketDa))}
            </p>
          ) : null}

          {editing ? (
            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-qist-card border border-qist-line bg-qist-surface p-3.5">
              <span className="flex flex-col gap-0.5">
                <span className="text-sm leading-[19px] font-semibold text-qist-ink">{t.active}</span>
                <span className="text-xs leading-[17px] text-qist-muted">{t.activeHint}</span>
              </span>
              <input type="checkbox" role="switch" checked={active} onChange={(e) => setActive(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-qist-primary" />
            </label>
          ) : null}

          {editing ? (
            <button
              type="button"
              onClick={remove}
              disabled={saving}
              className="flex items-center gap-2 self-start rounded-qist-field px-1 py-1 text-sm font-semibold text-qist-danger focus-visible:ring-3 focus-visible:ring-qist-primary-ring"
            >
              <Trash2 size={16} strokeWidth={2} />
              {confirmDelete ? t.confirmDelete : t.delete}
            </button>
          ) : null}

          {error ? (
            <p role="alert" className="rounded-qist-field bg-qist-danger-soft px-3 py-2 text-[13px] leading-[18px] text-qist-danger">
              {error}
            </p>
          ) : null}
        </main>
        <BottomActions>
          <QButton type="submit" disabled={!valid || saving || !loaded}>
            {saving ? t.saving : t.save}
          </QButton>
        </BottomActions>
      </form>
    </Screen>
  );
}
