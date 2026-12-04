// Browser-side calls to the cashier API. Errors come back as a readable French message.
import type { ApiError } from "@/lib/client-side/state";

export type Result<T> = { ok: true; data: T } | { ok: false; message: string };

export async function caisseApi<T>(path: string, init?: { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown }): Promise<Result<T>> {
  try {
    const res = await fetch(`/api/caisse/${path}`, {
      method: init?.method ?? "GET",
      headers: init?.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
    });
    const body = (await res.json().catch(() => null)) as T | ApiError | null;
    if (res.ok) return { ok: true, data: body as T };
    return { ok: false, message: (body as ApiError | null)?.message ?? `Erreur serveur (${res.status}).` };
  } catch {
    return { ok: false, message: "Connexion au serveur impossible. Vérifiez votre réseau." };
  }
}
