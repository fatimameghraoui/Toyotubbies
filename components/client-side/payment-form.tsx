"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { copy } from "@/lib/client-side/copy";
import { formatDa } from "@/lib/client-side/format";
import { cn } from "@/lib/utils";
import { Chip } from "./form";
import { QIcon } from "./icon";
import { QButton } from "./q-button";
import { BottomActions, Divider } from "./screen";

// Figma: 07 · Recharger (21:6185). Same layout for a top-up and for paying an installment.
// Card payments are real: the server creates a Chargily checkout and the client is redirected to it.
const t = copy.topUp;

/** What happens after submit: go to a page in the app, leave for Chargily's checkout, or show an error. */
export type SubmitResult =
  | { ok: true; next: string; external?: boolean }
  | { ok: false; message: string };

export type PaymentMethodOption<K extends string> = {
  key: K;
  label: string;
  detail: string;
  disabled?: boolean;
};

export function PaymentForm<K extends string>({
  title,
  heading,
  subtitle,
  amountLabel,
  amountDa,
  amountChoices,
  onAmountChange,
  methods,
  submitLabel,
  closeHref,
  onSubmit,
  notice,
}: {
  title: string;
  heading: string;
  subtitle: string;
  amountLabel: string;
  amountDa: number;
  amountChoices?: number[];
  onAmountChange?: (amountDa: number) => void;
  methods: PaymentMethodOption<K>[];
  submitLabel: string;
  closeHref: string;
  onSubmit: (method: K) => Promise<SubmitResult>;
  /** Optional block under the heading (e.g. the late-payment banner). */
  notice?: React.ReactNode;
}) {
  const router = useRouter();
  const [chosen, setChosen] = useState<K | null>(null);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A double tap must never start two payments.
  const busy = useRef(false);
  const firstEnabled = (methods.find((m) => !m.disabled) ?? methods[0]).key;
  const method = chosen && !methods.find((m) => m.key === chosen)?.disabled ? chosen : firstEnabled;
  const setMethod = setChosen;

  async function submit() {
    if (busy.current) return;
    busy.current = true;
    setPaying(true);
    setError(null);
    const result = await onSubmit(method);
    if (!result.ok) {
      setError(result.message);
      setPaying(false);
      busy.current = false;
      return;
    }
    if (result.external) window.location.assign(result.next);
    else router.push(result.next);
  }

  return (
    <>
      <header className="mb-1.5 flex h-[46px] w-full shrink-0 items-center justify-between px-5">
        <Link
          href={closeHref}
          aria-label={t.close}
          className="flex size-9 items-center justify-center rounded-qist-field bg-qist-surface focus-visible:ring-3 focus-visible:ring-qist-primary-ring"
        >
          <QIcon name="close" size={18} />
        </Link>
        <h1 className="text-lg leading-[25px] font-semibold text-qist-ink">{title}</h1>
        <span aria-hidden className="w-9" />
      </header>

      <main className="flex w-full flex-1 flex-col gap-3 px-5 py-2">
        <div className="flex w-full flex-col gap-1">
          <h2 className="text-[26px] leading-[31px] font-semibold text-qist-ink">{heading}</h2>
          <p className="text-sm leading-[19px] text-qist-muted">{subtitle}</p>
        </div>
        {notice}

        <section className="flex w-full flex-col items-center gap-[5px] rounded-qist-card border border-qist-line bg-qist-surface p-3.5 text-center">
          <p className="text-[13px] leading-[18px] font-medium text-qist-muted">{amountLabel}</p>
          <p className="text-[40px] leading-[47px] font-semibold text-qist-ink">{formatDa(amountDa)}</p>
          {amountChoices && onAmountChange ? (
            <div role="group" aria-label={t.otherAmount} className="mt-1 flex flex-wrap justify-center gap-[5px]">
              {amountChoices.map((value) => (
                <Chip
                  key={value}
                  size="sm"
                  label={formatDa(value)}
                  selected={value === amountDa}
                  onClick={() => onAmountChange(value)}
                />
              ))}
            </div>
          ) : null}
        </section>

        <fieldset className="flex w-full flex-col gap-3">
          <legend className="mb-3 text-xl leading-7 font-semibold text-qist-ink">{t.methodTitle}</legend>
          {methods.map((m) => {
            const selected = m.key === method;
            return (
              <label
                key={m.key}
                className={cn(
                  "flex w-full items-center gap-2 rounded-[14px] p-2.5 has-focus-visible:ring-3 has-focus-visible:ring-qist-primary-ring",
                  selected ? "border-2 border-qist-primary bg-qist-primary-soft" : "border border-qist-line bg-qist-surface",
                  m.disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
                )}
              >
                <input
                  type="radio"
                  name="method"
                  value={m.key}
                  checked={selected}
                  disabled={m.disabled}
                  onChange={() => setMethod(m.key)}
                  className="sr-only"
                />
                <span className="flex size-9 items-center justify-center rounded-qist-field bg-qist-surface">
                  <QIcon name="card-red" size={18} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-px">
                  <span className="text-[15px] leading-[21px] font-semibold text-qist-ink">{m.label}</span>
                  <span className="text-xs leading-[17px] text-qist-muted">{m.detail}</span>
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
            <dd className="text-sm leading-[19px] font-semibold text-qist-ink">{formatDa(amountDa)}</dd>
          </div>
          <div className="flex w-full items-center justify-between">
            <dt className="text-[13px] leading-[18px] text-qist-muted">{t.fees}</dt>
            <dd className="text-sm leading-[19px] font-semibold text-qist-success">{t.free}</dd>
          </div>
          <Divider />
          <div className="flex w-full items-center justify-between">
            <dt className="text-[13px] leading-[18px] text-qist-muted">{t.total}</dt>
            <dd className="text-lg leading-[25px] font-semibold text-qist-ink">{formatDa(amountDa)}</dd>
          </div>
        </dl>
      </main>

      <BottomActions className="gap-[5px] pt-2">
        {error ? (
          <p role="alert" className="w-full rounded-qist-field bg-qist-danger-soft px-3 py-2 text-[13px] leading-[18px] text-qist-danger">
            {error}
          </p>
        ) : null}
        <QButton size="compact" onClick={submit} disabled={paying} aria-live="polite">
          <QIcon name="lock" size={18} />
          {paying ? t.processing : submitLabel}
        </QButton>
        <p className="w-full text-center text-xs leading-[17px] font-medium text-qist-muted">{t.secured}</p>
      </BottomActions>
    </>
  );
}
