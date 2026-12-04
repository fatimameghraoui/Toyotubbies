"use client";

import { useState } from "react";
import { useDemo } from "@/components/client-side/demo-store";
import { PaymentForm } from "@/components/client-side/payment-form";
import { Screen } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";

// Figma: 07 · Recharger (21:6185) — adds money to the Qist card balance. Built as designed (wallet),
// see report note vs spec V0.3 (no wallet in the spec).
const t = copy.topUp;
const AMOUNTS = [1_000, 2_000, 5_000, 10_000];

export default function TopUpPage() {
  const { startCardPayment } = useDemo();
  const [amountDa, setAmountDa] = useState(2_000);

  return (
    <Screen>
      <PaymentForm
        title={t.title}
        heading={t.heading}
        subtitle={t.subtitle}
        amountLabel={t.amountLabel}
        amountDa={amountDa}
        amountChoices={AMOUNTS}
        onAmountChange={setAmountDa}
        methods={[
          { key: "EDAHABIA", label: "EDAHABIA", detail: copy.pay.byCard },
          { key: "CIB", label: "CIB", detail: copy.pay.byCard },
        ]}
        submitLabel={t.submit}
        closeHref="/client-side/carte"
        onSubmit={async (method) => {
          const r = await startCardPayment({ kind: "topup", amountDa }, method);
          return r.ok ? { ok: true, next: r.checkoutUrl, external: true } : r;
        }}
      />
    </Screen>
  );
}
