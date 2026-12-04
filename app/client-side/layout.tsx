import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { DemoStoreProvider } from "@/components/client-side/demo-store";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Qist · Espace client",
  description: "Achetez en magasin aujourd’hui, payez à votre rythme. Démo avec données synthétiques.",
};

export const viewport: Viewport = {
  themeColor: "#fffbfa",
};

export default function ClientSideLayout({ children }: LayoutProps<"/client-side">) {
  return (
    <div lang="fr" className={`${inter.variable} font-qist text-qist-ink antialiased`}>
      <DemoStoreProvider>{children}</DemoStoreProvider>
    </div>
  );
}
