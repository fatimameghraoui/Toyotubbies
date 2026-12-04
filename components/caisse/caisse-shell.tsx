"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Package, PlusCircle, ReceiptText } from "lucide-react";
import { InstallAppButton } from "@/components/pwa/pwa";
import { copy } from "@/lib/client-side/copy";
import { cn } from "@/lib/utils";

const t = copy.caisse;

/** Top bar of the cashier space (Figma M04 "En-tête caisse"). */
export function CaisseHeader({ action }: { action?: React.ReactNode }) {
  return (
    <header className="flex h-[52px] w-full shrink-0 items-center justify-between px-5">
      <Link href="/caisse" className="text-[23px] leading-8 font-semibold text-qist-brand-deep">
        {copy.welcome.wordmark}
      </Link>
      <div className="flex items-center gap-2">
        {action}
        <InstallAppButton label={t.install} />
        <span className="rounded-full bg-qist-primary-soft px-2.5 py-1 text-[11px] leading-4 font-semibold text-qist-link">
          {t.space}
        </span>
      </div>
    </header>
  );
}

const TABS = [
  { href: "/caisse", label: t.nav.products, icon: Package, owns: (p: string) => p === "/caisse" || p.startsWith("/caisse/produits") },
  { href: "/caisse/vente", label: t.nav.newSale, icon: PlusCircle, owns: (p: string) => p.startsWith("/caisse/vente") },
  { href: "/caisse/ventes", label: t.nav.sales, icon: ReceiptText, owns: (p: string) => p.startsWith("/caisse/ventes") },
];

/** Bottom navigation of the cashier space, always visible. */
export function CaisseNav() {
  const pathname = usePathname();
  // "/caisse/ventes" also starts with "/caisse/vente": check the most specific tab first.
  const active = [...TABS].reverse().find((tab) => tab.owns(pathname))?.href;
  return (
    <nav
      aria-label="Navigation caisse"
      className="sticky bottom-0 z-20 mx-auto h-(--qist-tabbar-h) w-full max-w-[390px] border-t border-qist-line bg-qist-surface pb-[max(18px,env(safe-area-inset-bottom))]"
    >
      <ul className="flex w-full items-center p-2">
        {TABS.map(({ href, label, icon: Icon }) => {
          const isActive = href === active;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center gap-[3px] rounded-qist-field py-[5px] text-xs leading-[17px] focus-visible:ring-3 focus-visible:ring-qist-primary-ring",
                  isActive ? "bg-qist-primary-soft font-semibold text-qist-link" : "font-medium text-qist-muted",
                )}
              >
                <Icon size={19} strokeWidth={isActive ? 2.2 : 1.8} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
