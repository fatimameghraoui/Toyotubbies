"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { copy } from "@/lib/client-side/copy";
import { cn } from "@/lib/utils";
import { QIcon } from "./icon";

export type TabKey = "home" | "map" | "scan" | "progress" | "plans" | "profile";

// One destination per tab. Sub-screens light up the tab they belong to.
const TABS: { key: TabKey; href: string; icon: string; activeIcon?: string; owns: string[] }[] = [
  { key: "home", href: "/client-side/carte", icon: "tab-home", owns: ["/carte", "/notifications", "/recharger"] },
  { key: "map", href: "/client-side/map", icon: "tab-map", owns: ["/map"] },
  { key: "scan", href: "/client-side/scanner", icon: "tab-scan", owns: ["/scanner", "/offre", "/plan-actif"] },
  {
    key: "progress",
    href: "/client-side/statistiques",
    icon: "tab-progress",
    activeIcon: "tab-progress-active",
    owns: ["/statistiques"],
  },
  { key: "plans", href: "/client-side/plans", icon: "tab-plans", owns: ["/plans", "/payer", "/paiement"] },
  { key: "profile", href: "/client-side/profil", icon: "tab-profile", activeIcon: "tab-profile-active", owns: ["/profil"] },
];

export function TabBar() {
  const pathname = usePathname();
  const active = TABS.find((tab) => tab.owns.some((p) => pathname.startsWith(`/client-side${p}`)))?.key;

  return (
    <nav
      aria-label="Navigation principale"
      className="sticky bottom-0 z-20 mx-auto h-(--qist-tabbar-h) w-full max-w-[390px] border-t border-qist-line bg-qist-surface pb-[max(18px,env(safe-area-inset-bottom))]"
    >
      <ul className="flex w-full items-center p-2">
        {TABS.map((tab) => {
          const isActive = tab.key === active;
          return (
            <li key={tab.key} className="flex-1">
              <Link
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center gap-[3px] rounded-qist-field py-[5px] text-[11px] leading-[17px] tracking-[-0.1px] whitespace-nowrap focus-visible:ring-3 focus-visible:ring-qist-primary-ring",
                  isActive ? "bg-qist-primary-soft font-semibold text-qist-link" : "font-medium text-qist-muted",
                )}
              >
                <QIcon name={isActive && tab.activeIcon ? tab.activeIcon : tab.icon} size={19} />
                {copy.tabs[tab.key]}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
