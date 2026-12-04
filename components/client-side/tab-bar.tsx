import Link from "next/link";
import { copy } from "@/lib/client-side/copy";
import { cn } from "@/lib/utils";
import { QIcon } from "./icon";

export type TabKey = "home" | "scan" | "progress" | "plans" | "profile";

// Accueil and Mes plans have no Figma frame yet: they point to the closest existing screens.
const TABS: { key: TabKey; href: string; icon: string; activeIcon?: string }[] = [
  { key: "home", href: "/client-side/carte", icon: "tab-home" },
  { key: "scan", href: "/client-side/plan-actif", icon: "tab-scan" },
  { key: "progress", href: "/client-side/carte", icon: "tab-progress", activeIcon: "tab-progress-active" },
  { key: "plans", href: "/client-side/statistiques", icon: "tab-plans" },
  { key: "profile", href: "/client-side/profil", icon: "tab-profile", activeIcon: "tab-profile-active" },
];

export function TabBar({ active }: { active: TabKey }) {
  return (
    <nav
      aria-label="Navigation principale"
      className="sticky bottom-0 z-10 w-full border-t border-qist-line bg-qist-surface pb-[env(safe-area-inset-bottom)]"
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
                  "flex flex-col items-center justify-center gap-[3px] rounded-qist-field py-[5px] text-xs leading-[17px]",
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
