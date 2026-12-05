import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { AdminSidebar } from "@/components/admin/admin-shell";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Qist · Console direction",
  description: "Indicateurs Qist calculés en direct depuis la base. Démo avec données synthétiques.",
};
export const viewport: Viewport = { themeColor: "#b62835" };

// Desktop-first console for the CEO / ops team: layout of the reference dashboard, look of the Qist apps
// (cream page, white bordered cards, Qist red, card gradient for the sidebar). Only chart tokens live here:
//  --viz-series / --viz-series-2  Qist red + amber, checked with the dataviz palette validator (all pass).
//  --viz-upcoming                 neutral ink for "not yet due" in the repayment donut (status = icon + label).
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      lang="fr"
      className={`${inter.variable} min-h-dvh bg-qist-bg font-qist text-qist-ink antialiased [--viz-grid:#f1e6e3] [--viz-series-2:#b07d1a] [--viz-series:#c42b37] [--viz-upcoming:#645a5b]`}
    >
      <Suspense fallback={<div className="h-11 lg:hidden" />}>
        <AdminSidebar />
      </Suspense>
      <div className="lg:ps-60">
        <main className="mx-auto flex max-w-[1280px] flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">{children}</main>
      </div>
    </div>
  );
}
