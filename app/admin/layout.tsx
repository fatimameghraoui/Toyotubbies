import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Qist · Console direction",
  description: "Indicateurs Qist calculés en direct depuis la base. Démo avec données synthétiques.",
};
export const viewport: Viewport = { themeColor: "#fffbfa" };

// Desktop-first console for the CEO / ops team. Chart colours (validated with the dataviz palette
// checker: categorical blue + status green/red, all ≥ 3:1 on white) live here as --viz-* tokens.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      lang="fr"
      className={`${inter.variable} min-h-dvh bg-qist-bg font-qist text-qist-ink antialiased [--viz-critical:#dc3c3d] [--viz-good:#0aac23] [--viz-grid:#eee6e4] [--viz-series:#257de0]`}
    >
      {children}
    </div>
  );
}
