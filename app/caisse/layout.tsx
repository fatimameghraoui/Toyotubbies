import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { CaisseNav } from "@/components/caisse/caisse-shell";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = { title: "Qist · Caisse", description: "Espace caisse du commerçant partenaire. Démo avec données synthétiques." };
export const viewport: Viewport = { themeColor: "#fffbfa" };

// Cashier space (merchant phone or tablet at the till). Same 390px mobile frame as Figma M01/M04.
// Screens read the URL (params, active tab), so they stream in under Suspense.
export default function CaisseLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      lang="fr"
      className={`${inter.variable} min-h-dvh bg-qist-bg font-qist text-qist-ink antialiased [--qist-actions-pb:12px] [--qist-tabbar-h:calc(66px+max(18px,env(safe-area-inset-bottom)))]`}
    >
      <Suspense fallback={<div className="min-h-[calc(100dvh-var(--qist-tabbar-h))]" />}>{children}</Suspense>
      <Suspense fallback={null}>
        <CaisseNav />
      </Suspense>
    </div>
  );
}
