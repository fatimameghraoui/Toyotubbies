"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, MapPin } from "lucide-react";
import { PageHeader } from "@/components/client-side/headers";
import { QButton } from "@/components/client-side/q-button";
import { QrScanner, type ScannerState } from "@/components/client-side/qr-scanner";
import { BottomActions, Screen, ScreenBody } from "@/components/client-side/screen";
import { parseSaleCode } from "@/lib/caisse/types";
import { copy } from "@/lib/client-side/copy";
import { cn } from "@/lib/utils";

// "Scanner" tab: reads the QR shown by the cashier (Figma M04) with the camera, or the reference typed
// by hand, then opens the real offer (/client-side/offre/<ref>, Figma C07).
const t = copy.scanner;

export default function ScannerPage() {
  const router = useRouter();
  const [cameraOn, setCameraOn] = useState(false);
  const [camera, setCamera] = useState<ScannerState>("idle");
  const [manual, setManual] = useState("");
  const [manualError, setManualError] = useState(false);

  function open(code: string) {
    setCameraOn(false);
    router.push(`/client-side/offre/${code}`);
  }

  function submitManual(e: React.FormEvent) {
    e.preventDefault();
    const code = parseSaleCode(manual);
    if (code) open(code);
    else setManualError(true);
  }

  const cameraMessage =
    camera === "denied" ? t.cameraDenied : camera === "unsupported" ? t.cameraUnsupported : camera === "starting" ? t.cameraStarting : null;

  return (
    <Screen>
      <PageHeader title={t.title} />
      <ScreenBody className="gap-3.5 pt-3 pb-4">
        <div className="flex w-full flex-col gap-1">
          <h2 className="text-[26px] leading-[31px] font-semibold text-qist-ink">{t.heading}</h2>
          <p className="text-sm leading-[19px] text-qist-muted">{t.subtitle}</p>
        </div>

        <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-qist-hero bg-qist-ink">
          <QrScanner active={cameraOn} onCode={open} onState={setCamera} />
          <div aria-hidden className="pointer-events-none relative z-10 size-[62%] rounded-qist-panel border-[3px] border-dashed border-white/80" />
          {camera !== "scanning" ? (
            <span className="absolute z-10 flex flex-col items-center gap-3 px-6 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-qist-surface text-qist-primary">
                <Camera size={26} strokeWidth={2} />
              </span>
              {cameraMessage ? <span className="text-sm leading-[19px] text-white/90">{cameraMessage}</span> : null}
            </span>
          ) : (
            <span className="absolute bottom-4 z-10 rounded-full bg-black/55 px-3 py-1 text-xs leading-[17px] font-medium text-white">
              {t.aim}
            </span>
          )}
        </div>

        <form onSubmit={submitManual} className="flex w-full flex-col gap-1.5">
          <label htmlFor="sale-ref" className="text-xs leading-4 font-medium text-qist-muted">
            {t.manualLabel}
          </label>
          <div className="flex w-full gap-2">
            <input
              id="sale-ref"
              value={manual}
              onChange={(e) => {
                setManual(e.target.value.toUpperCase());
                setManualError(false);
              }}
              placeholder="QV-7K2P9X"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              dir="ltr"
              aria-invalid={manualError}
              className={cn(
                "h-11 min-w-0 flex-1 rounded-qist-field border bg-qist-surface px-3 text-[15px] font-semibold tracking-wider text-qist-ink outline-none placeholder:font-normal placeholder:tracking-normal placeholder:text-qist-muted focus:border-qist-primary",
                manualError ? "border-qist-primary" : "border-qist-line",
              )}
            />
            <button
              type="submit"
              className="h-11 shrink-0 rounded-qist-field bg-qist-secondary px-4 text-sm font-semibold text-qist-link focus-visible:ring-3 focus-visible:ring-qist-primary-ring"
            >
              {t.manualSubmit}
            </button>
          </div>
          {manualError ? <p className="text-xs leading-[17px] text-qist-primary">{t.manualError}</p> : null}
        </form>

        <Link
          href="/client-side/map"
          className="flex items-center justify-center gap-1.5 self-center rounded-qist-field px-2 py-1 text-sm leading-[19px] font-semibold text-qist-link focus-visible:ring-3 focus-visible:ring-qist-primary-ring"
        >
          <MapPin size={16} strokeWidth={2.2} />
          {t.whereToPay}
        </Link>
      </ScreenBody>

      <BottomActions>
        {cameraOn ? (
          <QButton variant="outline" onClick={() => setCameraOn(false)}>
            {t.stopCamera}
          </QButton>
        ) : (
          <QButton
            onClick={() => {
              setCamera("idle");
              setCameraOn(true);
            }}
          >
            {t.startCamera}
          </QButton>
        )}
      </BottomActions>
    </Screen>
  );
}
