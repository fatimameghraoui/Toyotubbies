"use client";

import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { parseSaleCode } from "@/lib/caisse/types";

// Camera QR reader: getUserMedia + jsQR on canvas frames (works on Android, iPhone Safari and desktop
// browsers, unlike the native BarcodeDetector). Needs HTTPS or localhost. The camera only starts when
// the user taps (explicit consent) and is released as soon as a code is read or the screen closes.
const SCAN_EVERY_MS = 180;

export type ScannerState = "idle" | "starting" | "scanning" | "denied" | "unsupported";

export function QrScanner({
  active,
  onCode,
  onState,
}: {
  active: boolean;
  onCode: (saleCode: string) => void;
  onState: (state: ScannerState) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onCodeRef = useRef(onCode);
  const onStateRef = useRef(onState);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onCodeRef.current = onCode;
    onStateRef.current = onState;
  });

  useEffect(() => {
    if (!active) return;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia || !ctx) {
        onStateRef.current("unsupported");
        return;
      }
      onStateRef.current("starting");
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
          audio: false,
        });
      } catch {
        onStateRef.current("denied");
        return;
      }
      if (stopped || !videoRef.current) return;
      videoRef.current.srcObject = stream;
      await videoRef.current.play().catch(() => undefined);
      setReady(true);
      onStateRef.current("scanning");
      tick();
    }

    function tick() {
      if (stopped) return;
      const video = videoRef.current;
      if (video && ctx && video.readyState >= 2 && video.videoWidth) {
        // Downscale for speed; QR codes on a phone screen decode fine at ~640px.
        const scale = Math.min(1, 640 / video.videoWidth);
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const result = jsQR(image.data, image.width, image.height, { inversionAttempts: "dontInvert" });
        const code = result ? parseSaleCode(result.data) : null;
        if (code) {
          stop();
          onCodeRef.current(code);
          return;
        }
      }
      timer = setTimeout(tick, SCAN_EVERY_MS);
    }

    function stop() {
      stopped = true;
      if (timer) clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    }

    void start();
    return () => {
      stop();
      setReady(false);
    };
  }, [active]);

  return (
    <video
      ref={videoRef}
      muted
      playsInline
      aria-hidden
      className={ready ? "absolute inset-0 size-full rounded-qist-hero object-cover" : "hidden"}
    />
  );
}
