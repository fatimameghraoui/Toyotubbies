"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import QRCode from "qrcode";
import { CheckCircle2, ShoppingBag } from "lucide-react";
import { CaisseHeader } from "@/components/caisse/caisse-shell";
import { QButton, QButtonLink } from "@/components/client-side/q-button";
import { BottomActions, Screen } from "@/components/client-side/screen";
import { caisseApi } from "@/lib/caisse/api";
import { monthlyDa, type SaleStatus, type SaleView } from "@/lib/caisse/types";
import { copy } from "@/lib/client-side/copy";
import { formatDa } from "@/lib/client-side/format";
import { cn } from "@/lib/utils";

// Figma M04 · Caisse · QR à présenter au client. The QR holds the offer URL (so any phone camera
// opens it) and the reference is printed under it for typing. Status refreshes every 2.5 s.
const t = copy.caisse.qr;
const POLL_MS = 2_500;
const LIVE: SaleStatus[] = ["pending", "opened", "accepted"];

const STATUS_STYLE: Record<SaleStatus, string> = {
  pending: "text-qist-link",
  opened: "text-qist-warning",
  accepted: "text-qist-warning",
  paid: "text-qist-success",
  canceled: "text-qist-muted",
  expired: "text-qist-muted",
};

export default function SaleQrPage() {
  const code = String(useParams<{ code: string }>().code ?? "").toUpperCase();
  const router = useRouter();
  const [sale, setSale] = useState<SaleView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const r = await caisseApi<SaleView>(`sales/${encodeURIComponent(code)}`);
    if (r.ok) {
      setSale(r.data);
      setError(null);
    } else setError(r.message);
  }, [code]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first load
    void refresh();
  }, [refresh]);

  // Live status while the client is deciding.
  useEffect(() => {
    if (!sale || !LIVE.includes(sale.status)) return;
    const id = setInterval(() => void refresh(), POLL_MS);
    return () => clearInterval(id);
  }, [sale, refresh]);

  useEffect(() => {
    const url = `${window.location.origin}/client-side/offre/${code}`;
    void QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#282326", light: "#ffffff" } }).then(setSvg);
  }, [code]);

  async function editOffer() {
    if (!sale) return;
    setBusy(true);
    const r = await caisseApi<SaleView>(`sales/${encodeURIComponent(code)}/cancel`, { method: "POST" });
    if (!r.ok) {
      setError(r.message);
      setBusy(false);
      void refresh();
      return;
    }
    const q = new URLSearchParams({ nom: sale.productName, prix: String(sale.priceDa) });
    if (sale.productId) q.set("produit", sale.productId);
    router.push(`/caisse/vente?${q.toString()}`);
  }

  const status = sale?.status;
  const showQr = status === "pending" || status === "opened";

  return (
    <Screen>
      <CaisseHeader />
      <main className="flex w-full flex-1 flex-col gap-3 px-5 pt-2 pb-5">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[28px] leading-[34px] font-semibold text-qist-ink">{t.title}</h1>
          <p className="text-sm leading-[19px] text-qist-muted">{t.subtitle}</p>
        </div>

        {sale ? (
          <section className="flex items-center gap-3 rounded-qist-card border border-qist-line bg-qist-surface p-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-qist-field bg-qist-primary-soft text-qist-primary">
              <ShoppingBag size={22} strokeWidth={2} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] leading-[21px] font-semibold text-qist-ink">{sale.productName}</span>
              <span className="block text-xs leading-[17px] text-qist-muted">{sale.id}</span>
            </span>
            <span className="shrink-0 text-[17px] font-semibold text-qist-ink">{formatDa(sale.priceDa)}</span>
          </section>
        ) : null}

        <section
          aria-live="polite"
          className="flex flex-col items-center gap-3 rounded-qist-panel border border-qist-line bg-qist-surface px-4 pt-4 pb-5 text-center"
        >
          <p className={cn("text-xs leading-4 font-bold tracking-wide", status ? STATUS_STYLE[status] : "text-qist-muted")}>
            {status ? t.status[status] : "…"}
          </p>
          {status === "paid" ? (
            <div className="flex flex-col items-center gap-2 py-6">
              <CheckCircle2 size={72} strokeWidth={1.6} className="text-qist-success" />
              <p className="text-sm leading-[19px] text-qist-ink">{t.paidNote}</p>
            </div>
          ) : showQr || !sale ? (
            <div
              className={cn("size-[220px] [&_svg]:size-full", status === "opened" && "opacity-40", !svg && "animate-pulse rounded-qist-field bg-qist-primary-soft")}
              role="img"
              aria-label={t.reference(code)}
              dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
            />
          ) : status === "accepted" ? (
            <div className="flex flex-col items-center gap-3 py-8">
              <span aria-hidden className="size-12 animate-spin rounded-full border-4 border-qist-primary-soft border-t-qist-primary" />
            </div>
          ) : (
            <div className="py-8 text-sm text-qist-muted">{t.status[status ?? "expired"]}</div>
          )}
          <p dir="ltr" className="text-lg leading-6 font-bold tracking-wider text-qist-ink">
            {t.reference(code)}
          </p>
          {sale && showQr ? (
            <p className="text-xs leading-4 text-qist-muted">
              {t.validUntil(new Date(sale.expiresAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }))}
            </p>
          ) : null}
        </section>

        {sale ? (
          <dl className="flex flex-col gap-2 rounded-qist-card bg-qist-primary-soft p-3.5 text-sm leading-[19px]">
            <div className="flex justify-between gap-3">
              <dt className="text-qist-muted">{t.downPayment}</dt>
              <dd className="font-semibold text-qist-ink">{formatDa(sale.downPaymentDa)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-qist-muted">{t.plan}</dt>
              <dd className="text-end font-semibold text-qist-ink">
                {sale.months ? t.planValue(sale.months, formatDa(monthlyDa(sale.priceDa, sale.months))) : t.planPending}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-qist-muted">{t.fees}</dt>
              <dd className="font-semibold text-qist-ink">{t.zeroFees}</dd>
            </div>
          </dl>
        ) : null}
        <p className="text-[13px] leading-[18px] text-qist-muted">{t.note}</p>

        {error ? (
          <p role="alert" className="rounded-qist-field bg-qist-danger-soft px-3 py-2 text-[13px] leading-[18px] text-qist-danger">
            {error}
          </p>
        ) : null}
      </main>

      <BottomActions className="items-center gap-1.5">
        {showQr ? (
          <QButton variant="outline" onClick={editOffer} disabled={busy}>
            {t.edit}
          </QButton>
        ) : status && status !== "accepted" ? (
          <QButtonLink href="/caisse">{t.newSale}</QButtonLink>
        ) : null}
        <p className="text-xs leading-[17px] text-qist-muted">{t.step}</p>
      </BottomActions>
    </Screen>
  );
}
