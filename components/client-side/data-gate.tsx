"use client";

import { useDemo } from "./demo-store";
import { QButton } from "./q-button";
import { Screen } from "./screen";

/**
 * Shows the screens only once the client's data has come from the server (never placeholder numbers).
 * Pages are intentionally not rendered before that (like an auth gate); in `next dev` this shows the
 * harmless "instant-unrendered-segment" insight. Rendering them hidden is not possible: they compute
 * today's date, which Next.js refuses to freeze into prerendered HTML.
 */
export function DataGate({ children }: { children: React.ReactNode }) {
  const { status, notice, reload } = useDemo();
  if (status === "ready") return <>{children}</>;
  return <GateScreen status={status} notice={notice} reload={reload} />;
}

function GateScreen({
  status,
  notice,
  reload,
}: {
  status: "loading" | "error";
  notice: string | null;
  reload: () => Promise<void>;
}) {
  return (
    <Screen>
      <main className="flex w-full flex-1 flex-col items-center justify-center gap-4 px-5 text-center" aria-busy={status === "loading"}>
        {status === "loading" ? (
          <>
            <span aria-hidden className="size-10 animate-spin rounded-full border-4 border-qist-primary-soft border-t-qist-primary" />
            <p className="text-sm leading-[19px] text-qist-muted">Chargement de votre espace…</p>
          </>
        ) : (
          <>
            <p className="text-[17px] leading-[23px] font-semibold text-qist-ink">Serveur indisponible</p>
            <p className="text-sm leading-[19px] text-qist-muted">{notice}</p>
            <QButton variant="outline" size="sm" onClick={() => void reload()}>
              Réessayer
            </QButton>
          </>
        )}
      </main>
    </Screen>
  );
}
