"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useDemo } from "./demo-store";
import { qButtonVariants } from "./q-button";

/** "Découvrir la démo": resets the synthetic demo account in the database, then opens the app. */
export function DemoEntryLink({ children }: { children: React.ReactNode }) {
  const { reset } = useDemo();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      aria-busy={busy}
      onClick={async () => {
        setBusy(true);
        const r = await reset();
        if (r.ok) router.push("/client-side/carte");
        else setBusy(false);
      }}
      className={cn(qButtonVariants({ variant: "secondary", size: "lg" }), "w-full disabled:opacity-70")}
    >
      {children}
    </button>
  );
}
