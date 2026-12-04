import { Suspense } from "react";
import { Screen } from "@/components/client-side/screen";
import { TopUpForm } from "./top-up-form";

// Figma: 07 · Recharger (21:6185) — built as designed, see report note vs spec V0.3.
export default function TopUpPage() {
  return (
    <Screen>
      <Suspense fallback={<div className="flex-1" aria-busy="true" />}>
        <TopUpForm />
      </Suspense>
    </Screen>
  );
}
