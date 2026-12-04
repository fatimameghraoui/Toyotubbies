"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { QIcon } from "@/components/client-side/icon";
import { QButton } from "@/components/client-side/q-button";
import { BottomActions, Divider } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";
import { formatDa } from "@/lib/client-side/format";
import { cn } from "@/lib/utils";
import { demoCard } from "@/lib/mock/client-side";

const t = copy.topUp;
const METHODS = ["EDAHABIA", "CIB"] as const;
type Method = (typeof METHODS)[number];
/** Payment is simulated in the prototype (no gateway call). */
const SIMULATED_PAYMENT_MS = 1500;

function parseAmount(raw: string | null): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : demoCard.dueThisMonthDa;
}

export function TopUpForm() {
  const router = useRouter();
  const amount = parseAmount(useSearchParams().get("montant"));
  const [method, setMethod] = useState<Method>("EDAHABIA");
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (!paying) return;
    const id = setTimeout(() => router.push("/client-side/carte"), SIMULATED_PAYMENT_MS);
    return () => clearTimeout(id);
  }, [paying, router]);

  return (
    <>
      <header className="mt-2 mb-1.5 flex h-[46px] w-full shrink-0 items-center justify-between px-5">
        <Link
          href="/client-side/carte"
          aria-label={t.close}
          className="flex size-9 items-center justify-center rounded-qist-field bg-qist-surface focus-visible:ring-3 focus-visible:ring-qist-primary-ring"
        >
          <QIcon name="close" size={18} />
        </Link>
        <h1 className="text-lg leading-[25px] font-semibold text-qist-ink">{t.title}</h1>
        <span aria-hidden className="w-9" />
      </header>

      <main className="flex w-full flex-1 flex-col gap-3 px-5 py-2">
        <div className="flex w-full flex-col gap-1">
          <h2 className="text-[26px] leading-[31px] font-semibold text-qist-ink">{t.heading}</h2>
          <p className="text-sm leading-[19px] text-qist-muted">{t.subtitle}</p>
        </div>

        <section className="flex w-full flex-col gap-[5px] rounded-qist-card border border-qist-line bg-qist-surface p-3.5 text-center">
          <p className="text-[13px] leading-[18px] font-medium text-qist-muted">{t.amountLabel}</p>
          <p className="text-[40px] leading-[47px] font-semibold text-qist-ink">{formatDa(amount)}</p>
        </section>

        <fieldset className="flex w-full flex-col gap-3">
          <legend className="mb-3 text-xl leading-7 font-semibold text-qist-ink">{t.methodTitle}</legend>
          {METHODS.map((m) => {
            const selected = m === method;
            return (
              <label
                key={m}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-2 rounded-[14px] p-2.5 has-focus-visible:ring-3 has-focus-visible:ring-qist-primary-ring",
                  selected ? "border-2 border-qist-primary bg-qist-primary-soft" : "border border-qist-line bg-qist-surface",
                )}
              >
                <input
                  type="radio"
                  name="method"
                  value={m}
                  checked={selected}
                  onChange={() => setMethod(m)}
                  className="sr-only"
                />
                <span className="flex size-9 items-center justify-center rounded-qist-field bg-qist-surface">
                  <QIcon name="card-red" size={18} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-px">
                  <span className="text-[15px] leading-[21px] font-semibold text-qist-ink">{m}</span>
                  <span className="text-xs leading-[17px] text-qist-muted">{t.credited}</span>
                </span>
                {selected ? (
                  <QIcon name="radio-selected" size={18} />
                ) : (
                  <span aria-hidden className="size-[18px] rounded-full border border-qist-muted bg-qist-surface" />
                )}
              </label>
            );
          })}
        </fieldset>

        <dl className="flex w-full flex-col gap-[5px] rounded-qist-card border border-qist-line bg-qist-surface p-3">
          <div className="flex w-full items-center justify-between">
            <dt className="text-[13px] leading-[18px] text-qist-muted">{t.amount}</dt>
            <dd className="text-sm leading-[19px] font-semibold text-qist-ink">{formatDa(amount)}</dd>
          </div>
          <div className="flex w-full items-center justify-between">
            <dt className="text-[13px] leading-[18px] text-qist-muted">{t.fees}</dt>
            <dd className="text-sm leading-[19px] font-semibold text-qist-success">{t.free}</dd>
          </div>
          <Divider />
          <div className="flex w-full items-center justify-between">
            <dt className="text-[13px] leading-[18px] text-qist-muted">{t.total}</dt>
            <dd className="text-lg leading-[25px] font-semibold text-qist-ink">{formatDa(amount)}</dd>
          </div>
        </dl>
      </main>

      <BottomActions className="gap-[5px] pt-2">
        <QButton size="compact" onClick={() => setPaying(true)} disabled={paying} aria-live="polite">
          <QIcon name="lock" size={18} />
          {paying ? t.processing : t.submit}
        </QButton>
        <p className="w-full text-center text-xs leading-[17px] font-medium text-qist-muted">{t.secured}</p>
      </BottomActions>
    </>
  );
}
