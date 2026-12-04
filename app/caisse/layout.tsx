import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { CaisseNav } from "@/components/caisse/caisse-shell";
import { RegisterServiceWorker } from "@/components/pwa/pwa";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Qist · Caisse",
  description: "Espace caisse du commerçant partenaire. Démo avec données synthétiques.",
  // Installable app (PWA) scoped to /caisse — see public/pwa/caisse.webmanifest and public/sw.js.
  manifest: "/pwa/caisse.webmanifest",
  applicationName: "Qist Caisse",
  icons: {
    icon: [
      { url: "/pwa/caisse/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/pwa/caisse/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/pwa/caisse/apple-touch-icon.png",
  },
  appleWebApp: { capable: true, title: "Qist Caisse", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};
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
      <RegisterServiceWorker />
    </div>
  );
}
