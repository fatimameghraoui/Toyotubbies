import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { DemoStoreProvider } from "@/components/client-side/demo-store";
import { RegisterServiceWorker } from "@/components/pwa/pwa";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Qist · Espace client",
  description: "Achetez en magasin aujourd’hui, payez à votre rythme. Démo avec données synthétiques.",
  // Installable app (PWA) scoped to /client-side — see public/pwa/client.webmanifest and public/sw.js.
  manifest: "/pwa/client.webmanifest",
  applicationName: "Qist",
  icons: {
    icon: [
      { url: "/pwa/client/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/pwa/client/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/pwa/client/apple-touch-icon.png",
  },
  appleWebApp: { capable: true, title: "Qist", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#fffbfa",
};

export default function ClientSideLayout({ children }: LayoutProps<"/client-side">) {
  return (
    <div lang="fr" className={`${inter.variable} font-qist text-qist-ink antialiased`}>
      <DemoStoreProvider>{children}</DemoStoreProvider>
      <RegisterServiceWorker />
    </div>
  );
}
