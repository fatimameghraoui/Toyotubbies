"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, MapPinned, RefreshCw, ScanLine, Store } from "lucide-react";
import { adminCopy } from "@/lib/admin/copy";
import { cn } from "@/lib/utils";

// Console chrome matching the reference dashboard: red sidebar (white text ≥ 4.5:1 on both gradient
// stops), light page, white cards. Colours are tokens set in app/admin/layout.tsx.
const t = adminCopy;

const PAGES = [
  { href: "/admin", label: t.sidebar.overview, icon: LayoutDashboard },
  { href: "/admin/expansion", label: t.sidebar.expansion, icon: MapPinned },
] as const;
const APPS = [
  { href: "/caisse", label: t.sidebar.caisse, icon: Store },
  { href: "/client-side/carte", label: t.sidebar.client, icon: ScanLine },
] as const;

export function AdminSidebar() {
  const pathname = usePathname();
  return (
    <>
      {/* Desktop: fixed sidebar */}
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-60 flex-col bg-linear-to-b from-qist-card-from to-qist-card-via text-white lg:flex">
        <div className="flex items-baseline gap-2 px-6 pt-6 pb-8">
          <span className="text-[26px] leading-8 font-semibold">Qist.</span>
          <span className="text-xs font-semibold tracking-wide text-white/85 uppercase">Console</span>
        </div>
        <nav aria-label={t.sidebar.label} className="flex flex-1 flex-col gap-1 px-3">
          {PAGES.map((p) => (
            <SideLink key={p.href} {...p} active={pathname === p.href} />
          ))}
          <p className="mt-6 mb-1 px-3 text-[11px] font-semibold tracking-wider text-white/75 uppercase">{t.sidebar.apps}</p>
          {APPS.map((p) => (
            <SideLink key={p.href} {...p} active={false} />
          ))}
        </nav>
        <p className="px-6 pb-6 text-[11px] leading-4 text-white/80">{t.sidebar.footer}</p>
      </aside>

      {/* Mobile / tablet: brand bar with the two pages */}
      <div className="sticky top-0 z-40 flex items-center gap-3 bg-linear-to-r from-qist-card-from to-qist-card-via px-4 py-2.5 text-white lg:hidden">
        <span className="text-[19px] leading-6 font-semibold">Qist.</span>
        <nav aria-label={t.sidebar.label} className="flex gap-1 overflow-x-auto">
          {PAGES.map((p) => (
            <Link
              key={p.href}
              href={p.href}
              aria-current={pathname === p.href ? "page" : undefined}
              className={cn(
                "rounded-full px-3 py-1 text-[13px] font-semibold whitespace-nowrap",
                pathname === p.href ? "bg-white text-qist-link" : "text-white hover:bg-white/15",
              )}
            >
              {p.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}

function SideLink({ href, label, icon: Icon, active }: { href: string; label: string; icon: typeof Store; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-white",
        active ? "bg-white text-qist-link shadow-sm" : "text-white hover:bg-white/15",
      )}
    >
      <Icon size={18} strokeWidth={2.2} aria-hidden />
      {label}
    </Link>
  );
}

/** Page title row: small caps eyebrow like the reference ("OVERVIEW"), plus status and refresh. */
export function PageHeader({
  title,
  badge,
  updatedAt,
  onRefresh,
  loading,
  children,
}: {
  title: string;
  badge?: string;
  updatedAt?: string;
  onRefresh?: () => void;
  loading?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <h1 className="text-[13px] font-bold tracking-[0.12em] text-qist-ink uppercase">{title}</h1>
      {badge ? <span className="rounded-full bg-qist-warning-soft px-2.5 py-1 text-[11px] font-semibold text-qist-warning">{badge}</span> : null}
      {children}
      <div className="ms-auto flex items-center gap-3">
        {updatedAt ? (
          <span className="hidden text-xs text-qist-muted sm:inline">
            {t.updated(new Date(updatedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }))}
          </span>
        ) : null}
        {onRefresh ? (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-full border border-qist-line bg-qist-surface px-3.5 py-1.5 text-[13px] font-semibold text-qist-link shadow-sm disabled:opacity-60"
          >
            <RefreshCw size={14} strokeWidth={2.2} className={loading ? "animate-spin" : undefined} aria-hidden />
            {t.refresh}
          </button>
        ) : null}
      </div>
    </header>
  );
}

/** White bordered panel, same radius and border as the Qist apps. */
export function Card({
  title,
  subtitle,
  action,
  className,
  children,
}: {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-4 rounded-qist-panel border border-qist-line bg-qist-surface p-5", className)}>
      {title ? (
        <header className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-[13px] font-bold tracking-[0.08em] text-qist-ink uppercase">{title}</h2>
            {subtitle ? <p className="text-xs leading-[17px] text-qist-muted">{subtitle}</p> : null}
          </div>
          {action}
        </header>
      ) : null}
      {children}
    </section>
  );
}

/** KPI tile: round soft icon chip (Qist tones) + value, like the reference's top row. Value stays in ink. */
export function StatCard({
  icon: Icon,
  tone,
  label,
  value,
  sub,
}: {
  icon: typeof Store;
  tone: "primary" | "deep" | "warning" | "success";
  label: string;
  value: string;
  sub?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-4 rounded-qist-panel border border-qist-line bg-qist-surface p-5">
      <span
        aria-hidden
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-full",
          tone === "primary" && "bg-qist-primary-soft text-qist-primary",
          tone === "deep" && "bg-qist-secondary text-qist-brand-deep",
          tone === "warning" && "bg-qist-warning-soft text-qist-warning",
          tone === "success" && "bg-qist-success-soft text-qist-success",
        )}
      >
        <Icon size={22} strokeWidth={2.2} />
      </span>
      <div className="flex min-w-0 flex-col">
        <span className="text-[24px] leading-[30px] font-bold text-qist-ink tabular-nums">{value}</span>
        <span className="text-[13px] leading-[18px] text-qist-muted">{label}</span>
        {sub ? <span className="mt-0.5 text-xs leading-[17px] text-qist-muted">{sub}</span> : null}
      </div>
    </div>
  );
}
