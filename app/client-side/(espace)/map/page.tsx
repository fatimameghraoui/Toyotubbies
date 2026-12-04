"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Glasses,
  Laptop,
  LayoutGrid,
  LocateFixed,
  MapPin,
  Navigation,
  Refrigerator,
  Search,
  Shirt,
  Smartphone,
  Sofa,
  Store,
  type LucideIcon,
} from "lucide-react";
import { useDemo } from "@/components/client-side/demo-store";
import { QButtonLink } from "@/components/client-side/q-button";
import { Screen } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { activePlans } from "@/lib/client-side/ledger";
import { DEMO_POSITION, withDistances, type PartnerStore, type StoreCategory } from "@/lib/mock/stores";
import { cn } from "@/lib/utils";

// Partner-store map (nav tab). Inspired by the "map + floating search + category circles" reference,
// in Qist's colours. Stores come from GET /api/stores (Neon). Distances are computed on the phone:
// the position is never sent.
const t = copy.map;

const StoreMap = dynamic(() => import("@/components/client-side/store-map"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-[#f2ece9]" />,
});

type Filter = StoreCategory | "all" | "mine";

const FILTERS: { key: Filter; icon: LucideIcon; label: string }[] = [
  { key: "all", icon: LayoutGrid, label: t.all },
  { key: "electromenager", icon: Refrigerator, label: "Électro" },
  { key: "mode", icon: Shirt, label: t.categories.mode },
  { key: "meubles", icon: Sofa, label: t.categories.meubles },
  { key: "telephonie", icon: Smartphone, label: "Téléphones" },
  { key: "informatique", icon: Laptop, label: "Info" },
  { key: "optique", icon: Glasses, label: t.categories.optique },
  { key: "mine", icon: Store, label: "Mes magasins" },
];

const CATEGORY_ICON: Record<StoreCategory, LucideIcon> = {
  electromenager: Refrigerator,
  mode: Shirt,
  meubles: Sofa,
  telephonie: Smartphone,
  informatique: Laptop,
  optique: Glasses,
};

type Position = { lat: number; lng: number; fromDevice: boolean };

const floatButton =
  "flex size-10 items-center justify-center rounded-full bg-qist-surface text-qist-ink shadow-[0_4px_14px_rgb(40_35_38/0.16)] focus-visible:ring-3 focus-visible:ring-qist-primary-ring";

export default function MapPage() {
  const { plans } = useDemo();
  const [stores, setStores] = useState<PartnerStore[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [position, setPosition] = useState<Position>({ ...DEMO_POSITION, fromDevice: false });
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focus, setFocus] = useState({ target: { lat: DEMO_POSITION.lat, lng: DEMO_POSITION.lng }, zoom: 12 });
  const rowRefs = useRef(new Map<string, HTMLLIElement>());

  useEffect(() => {
    let cancelled = false;
    fetch("/api/stores", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ stores: PartnerStore[] }>) : Promise.reject(new Error(String(r.status)))))
      .then((data) => {
        if (!cancelled) setStores(data.stores);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const planStoreIds = useMemo(() => activePlans(plans).map((p) => p.storeId), [plans]);

  const visible = useMemo(() => {
    const list = withDistances(stores, position, {
      category: filter === "all" || filter === "mine" ? null : filter,
      q: query,
    });
    return filter === "mine" ? list.filter((s) => planStoreIds.includes(s.id)) : list;
  }, [stores, position, filter, query, planStoreIds]);

  function select(id: string, from: "map" | "list") {
    const store = stores.find((s) => s.id === id);
    if (!store) return;
    setSelectedId(id);
    setFocus({ target: { lat: store.lat, lng: store.lng }, zoom: 14 });
    // After the row has expanded, so its actions end up above the nav bar.
    if (from === "map") {
      setTimeout(() => rowRefs.current.get(id)?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
    }
    else window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function recenter() {
    setSelectedId(null);
    setFocus({ target: { lat: position.lat, lng: position.lng }, zoom: 12 });
  }

  // Asked only when the user taps "Autour de moi" (explicit consent, Law 18-07).
  function locate() {
    if (!("geolocation" in navigator)) {
      setLocationNote(t.locationDenied);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude, fromDevice: true };
        setPosition(next);
        setFocus({ target: { lat: next.lat, lng: next.lng }, zoom: 12 });
        setLocationNote(null);
        setLocating(false);
      },
      () => {
        setLocationNote(t.locationDenied);
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300_000 },
    );
  }

  return (
    <Screen>
      {/* Map: its own stacking context so Leaflet's z-indexes never cover the nav bar. */}
      <div className="relative isolate h-[clamp(300px,46dvh,420px)] w-full shrink-0 overflow-hidden">
        <StoreMap
          stores={visible}
          position={position}
          selectedId={selectedId}
          planStoreIds={planStoreIds}
          focus={focus}
          onSelect={(id) => select(id, "map")}
        />
        <div className="pointer-events-none absolute top-4 start-4 z-[1000] flex items-center gap-2">
          <h1 className="pointer-events-auto rounded-full bg-qist-surface px-3.5 py-2 text-sm leading-[19px] font-semibold text-qist-ink shadow-[0_4px_14px_rgb(40_35_38/0.16)]">
            {t.title}
          </h1>
        </div>
        <button
          type="button"
          onClick={recenter}
          aria-label={t.recenter}
          className={cn(floatButton, "absolute end-4 bottom-[64px] z-[1000] size-11 text-qist-primary")}
        >
          <Navigation size={18} strokeWidth={2.2} className="fill-current" />
        </button>
      </div>

      <main className="relative z-10 -mt-12 flex w-full flex-1 flex-col gap-3 px-4 pb-5">
        {/* Floating search card */}
        <section className="flex w-full items-center gap-2 rounded-qist-panel border border-qist-line bg-qist-surface py-1 ps-3 pe-2 shadow-[0_10px_30px_rgb(40_35_38/0.10)]">
          <div className="flex min-w-0 flex-1 flex-col">
            <label className="flex h-12 items-center gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-qist-primary-soft text-qist-primary">
                <Search size={15} strokeWidth={2.4} />
              </span>
              <span className="sr-only">{t.search}</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.search}
                className="min-w-0 flex-1 bg-transparent text-[15px] leading-[21px] font-medium text-qist-ink outline-none placeholder:text-qist-muted"
              />
            </label>
            <div className="h-px w-full bg-qist-line" />
            <div className="flex h-12 items-center gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-qist-primary-soft text-qist-primary">
                <MapPin size={15} strokeWidth={2.4} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] leading-[19px] font-medium text-qist-ink">{t.nearMe}</p>
                <p className="truncate text-xs leading-4 text-qist-muted">
                  {locating ? t.locating : position.fromDevice ? t.myPosition : t.demoPosition}
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={locate}
            disabled={locating}
            aria-label={t.nearMe}
            className="flex size-11 shrink-0 items-center justify-center rounded-qist-field bg-qist-primary-soft text-qist-primary focus-visible:ring-3 focus-visible:ring-qist-primary-ring disabled:opacity-60"
          >
            <LocateFixed size={20} strokeWidth={2.2} className={cn(locating && "animate-spin")} />
          </button>
        </section>
        {locationNote ? <p className="px-1 text-xs leading-[17px] text-qist-muted">{locationNote}</p> : null}

        {/* Category circles */}
        <section aria-label={t.categoriesTitle} className="rounded-qist-panel border border-qist-line bg-qist-surface px-2 py-3.5">
          <ul className="grid grid-cols-4 gap-y-3">
            {FILTERS.map(({ key, icon: Icon, label }) => {
              const active = filter === key;
              return (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => setFilter(key)}
                    aria-pressed={active}
                    className="group flex w-full flex-col items-center gap-1.5 rounded-qist-field py-0.5 focus-visible:ring-3 focus-visible:ring-qist-primary-ring"
                  >
                    <span
                      className={cn(
                        "flex size-[52px] items-center justify-center rounded-full transition-colors",
                        active ? "bg-qist-primary text-white" : "bg-qist-primary-soft text-qist-primary",
                      )}
                    >
                      <Icon size={22} strokeWidth={2} />
                    </span>
                    <span
                      className={cn(
                        "text-xs leading-[17px]",
                        active ? "font-semibold text-qist-link" : "font-medium text-qist-ink",
                      )}
                    >
                      {label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Store list, nearest first */}
        <div className="flex items-end justify-between px-1 pt-1">
          <h2 className="text-[17px] leading-[22px] font-semibold text-qist-ink">{t.nearest(visible.length)}</h2>
        </div>

        {loadError ? (
          <p role="alert" className="rounded-qist-card bg-qist-danger-soft p-4 text-sm leading-[19px] text-qist-danger">
            {t.loadError}
          </p>
        ) : visible.length === 0 ? (
          <p className="rounded-qist-card border border-qist-line bg-qist-surface p-4 text-sm leading-[19px] text-qist-muted">
            {t.none}
          </p>
        ) : (
          <ul className="flex w-full flex-col gap-2">
            {visible.map((s) => {
              const Icon = CATEGORY_ICON[s.category];
              const selected = s.id === selectedId;
              const hasPlan = planStoreIds.includes(s.id);
              return (
                <li
                  key={s.id}
                  ref={(el) => {
                    if (el) rowRefs.current.set(s.id, el);
                    else rowRefs.current.delete(s.id);
                  }}
                  className={cn(
                    "scroll-mb-[calc(var(--qist-tabbar-h,0px)+12px)] overflow-hidden rounded-qist-card border bg-qist-surface transition-colors",
                    selected ? "border-qist-primary-ring" : "border-qist-line",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => select(s.id, "list")}
                    aria-expanded={selected}
                    aria-label={t.centerOn(s.name)}
                    className="flex w-full items-center gap-3 p-3 text-start focus-visible:ring-3 focus-visible:ring-qist-primary-ring focus-visible:outline-none"
                  >
                    <span
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-full",
                        selected ? "bg-qist-primary text-white" : "bg-qist-primary-soft text-qist-primary",
                      )}
                    >
                      <Icon size={18} strokeWidth={2} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[15px] leading-[21px] font-semibold text-qist-ink">{s.name}</span>
                      <span className="truncate text-xs leading-[17px] text-qist-muted">
                        {t.categories[s.category]} · {s.commune}
                      </span>
                    </span>
                    <span className="shrink-0 text-[13px] leading-[18px] font-semibold text-qist-ink">
                      {t.distance(s.distanceKm)}
                    </span>
                  </button>
                  {selected ? (
                    <div className="flex flex-col gap-2.5 border-t border-qist-line px-3 pt-2.5 pb-3">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-[17px] text-qist-muted">
                        <span>{s.address}</span>
                        <span aria-hidden>·</span>
                        <span>{s.openingHours}</span>
                        {hasPlan ? (
                          <span className="rounded-full bg-qist-success-soft px-2 py-0.5 font-semibold text-qist-success">
                            {t.hasPlan}
                          </span>
                        ) : null}
                      </div>
                      <div className="flex gap-2">
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-qist-field bg-qist-secondary text-sm font-semibold text-qist-link focus-visible:ring-3 focus-visible:ring-qist-primary-ring"
                        >
                          <Navigation size={15} strokeWidth={2.2} />
                          {t.directions}
                        </a>
                        <QButtonLink href="/client-side/scanner" size="compact" className="h-10 flex-[1.6]">
                          {t.payInStore}
                        </QButtonLink>
                      </div>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}

        <p className="px-1 text-xs leading-[17px] text-qist-muted">
          {t.privacy} {t.synthetic}
        </p>
      </main>
    </Screen>
  );
}
