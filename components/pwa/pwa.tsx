"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { cn } from "@/lib/utils";

/** Registers /sw.js (production only: in dev a cached build would hide code changes). */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);
  return null;
}

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * "Install the app" button. Android/desktop Chrome & Edge: opens the browser's install prompt.
 * iPhone (no prompt API): shows the Share → "Sur l'écran d'accueil" hint. Hidden once installed.
 */
export function InstallAppButton({ label, className }: { label: string; className?: string }) {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    if (isStandalone()) return;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    const onInstalled = () => setEvent(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    const timer = setTimeout(() => setIos(/iphone|ipad|ipod/i.test(navigator.userAgent)), 0);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!event && !ios) return null;

  async function install() {
    if (event) {
      await event.prompt();
      await event.userChoice;
      setEvent(null);
    } else setHint((h) => !h);
  }

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={() => void install()}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-qist-line bg-qist-surface px-2.5 py-1 text-[11px] leading-4 font-semibold text-qist-link focus-visible:ring-3 focus-visible:ring-qist-primary-ring",
          className,
        )}
      >
        <Download size={13} strokeWidth={2.4} />
        {label}
      </button>
      {hint ? (
        <span role="status" className="absolute end-0 top-full z-40 mt-2 w-56 rounded-qist-field bg-qist-ink p-2.5 text-xs leading-[17px] text-white shadow-lg">
          Dans Safari, touchez Partager puis « Sur l’écran d’accueil ».
        </span>
      ) : null}
    </span>
  );
}
