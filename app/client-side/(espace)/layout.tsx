import { Suspense } from "react";
import { DataGate } from "@/components/client-side/data-gate";
import { NoticeToast } from "@/components/client-side/notice-toast";
import { TabBar } from "@/components/client-side/tab-bar";

// Logged-in client area: the nav bar stays on every screen. Signup (inscription/*) has no nav bar.
// --qist-tabbar-h = border + 65px bar + home-indicator zone; screens and sticky actions sit above it.
export default function ClientAreaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-qist-bg [--qist-actions-pb:12px] [--qist-tabbar-h:calc(66px+max(18px,env(safe-area-inset-bottom)))]">
      <DataGate>{children}</DataGate>
      <NoticeToast />
      {/* The tab bar reads the URL: on dynamic routes (/offre/[code]) it streams in. */}
      <Suspense fallback={<div aria-hidden className="h-(--qist-tabbar-h)" />}>
        <TabBar />
      </Suspense>
    </div>
  );
}
