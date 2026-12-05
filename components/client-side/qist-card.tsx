"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Eye, EyeOff, RotateCcw } from "lucide-react";
import { copy } from "@/lib/client-side/copy";
import { cardIdentityFor } from "@/lib/mock/client-side";
import { cn } from "@/lib/utils";
import { useDemo } from "./demo-store";
import { QIcon } from "./icon";

// Virtual card that flips (tap) to show its details on the back, like neobank cards: number, expiry
// and CVV stay masked until "Afficher" and are masked again after 30 s or when the card turns back.
const t = copy.card;
const REVEAL_MS = 30_000;

const face =
  "absolute inset-0 flex flex-col rounded-qist-panel bg-linear-128 from-qist-card-from from-3% via-qist-card-via via-48% to-qist-card-to to-87% text-white backface-hidden";
const iconButton =
  "flex size-8 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none";

export function QistCard({ frozen }: { frozen: boolean }) {
  const card = cardIdentityFor(useDemo().profile);
  const MASKED_NUMBER = `••••  ••••  ••••  ${card.last4}`;
  const [flipped, setFlipped] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!revealed) return;
    const id = setTimeout(() => setRevealed(false), REVEAL_MS);
    return () => clearTimeout(id);
  }, [revealed]);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(id);
  }, [copied]);

  function turn(toBack: boolean) {
    setFlipped(toBack);
    if (!toBack) setRevealed(false);
  }

  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(card.number.replace(/\s/g, ""));
      setCopied(true);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  }

  return (
    <section
      aria-label={t.title}
      className={cn("h-[194px] w-full shrink-0 perspective-[1200px] transition-opacity", frozen && "opacity-60 grayscale")}
    >
      <div
        className={cn(
          "relative size-full transition-transform duration-500 ease-out transform-3d motion-reduce:transition-none",
          flipped && "rotate-y-180",
        )}
      >
        {/* Front */}
        <button
          type="button"
          onClick={() => turn(true)}
          aria-label={t.flip}
          aria-hidden={flipped}
          tabIndex={flipped ? -1 : 0}
          className={cn(face, "justify-between p-4 text-start focus-visible:ring-3 focus-visible:ring-qist-primary-ring focus-visible:outline-none")}
        >
          <span className="flex w-full items-center justify-between">
            <span className="text-[23px] leading-8 font-semibold">{copy.welcome.wordmark}</span>
            <span className="rounded-full bg-qist-card-tag px-2.5 py-1 text-xs leading-[17px] font-medium">{t.virtual}</span>
          </span>
          <QIcon name="chip" size={28} />
          <span dir="ltr" className="text-[19px] leading-[27px] font-medium whitespace-pre">
            {MASKED_NUMBER}
          </span>
          <span className="flex w-full items-center justify-between text-xs leading-[17px]">
            <span className="font-semibold">{card.holder}</span>
            <span className="flex items-center gap-1.5 font-medium" dir="ltr">
              {card.expiry}
              <RotateCcw size={13} strokeWidth={2.2} aria-hidden className="opacity-70" />
            </span>
          </span>
        </button>

        {/* Back */}
        <div className={cn(face, "rotate-y-180 overflow-hidden")} aria-hidden={!flipped}>
          <div aria-hidden className="mt-4 h-9 w-full shrink-0 bg-black/75" />
          <div className="flex flex-1 flex-col justify-between px-4 pt-2.5 pb-3.5">
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] leading-4 text-white/70">{t.number}</p>
                <p dir="ltr" className="text-[17px] leading-6 font-semibold tracking-wide whitespace-pre tabular-nums">
                  {revealed ? card.number.replace(/ /g, "  ") : MASKED_NUMBER}
                </p>
              </div>
              <button
                type="button"
                onClick={copyNumber}
                disabled={!revealed || !flipped}
                tabIndex={flipped ? 0 : -1}
                aria-label={copied ? t.copied : t.copyNumber}
                className={cn(iconButton, "disabled:opacity-40")}
              >
                {copied ? <Check size={15} strokeWidth={2.4} /> : <Copy size={15} strokeWidth={2.2} />}
              </button>
            </div>

            <div className="flex items-end gap-6">
              <div>
                <p className="text-[11px] leading-4 text-white/70">{t.expiry}</p>
                <p dir="ltr" className="text-[15px] leading-5 font-semibold tabular-nums">
                  {card.expiry}
                </p>
              </div>
              <div>
                <p className="text-[11px] leading-4 text-white/70">{t.cvv}</p>
                <p dir="ltr" className="rounded-md bg-white px-2 text-[15px] leading-5 font-semibold text-qist-ink tabular-nums">
                  {revealed ? card.cvv : "•••"}
                </p>
              </div>
              <p className="ms-auto self-center text-end text-[10px] leading-[13px] text-white/70">{t.detailsNote}</p>
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setRevealed((r) => !r)}
                tabIndex={flipped ? 0 : -1}
                aria-pressed={revealed}
                className="flex h-8 items-center gap-1.5 rounded-full bg-white/15 px-3 text-xs leading-[17px] font-semibold transition-colors hover:bg-white/25 focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:outline-none"
              >
                {revealed ? <EyeOff size={14} strokeWidth={2.2} /> : <Eye size={14} strokeWidth={2.2} />}
                {revealed ? t.hideDetails : t.showDetails}
              </button>
              <button type="button" onClick={() => turn(false)} tabIndex={flipped ? 0 : -1} aria-label={t.flip} className={iconButton}>
                <RotateCcw size={15} strokeWidth={2.2} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
