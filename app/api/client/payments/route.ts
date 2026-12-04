import type { NextRequest } from "next/server";
import { ApiFailure } from "@/lib/server/client-repo";
import { handle, readJson } from "@/lib/server/http";
import { startPayment, type CardMethod } from "@/lib/server/payments";

const METHODS: CardMethod[] = ["EDAHABIA", "CIB"];

/** Starts a card payment: creates a Chargily checkout and returns its URL to redirect the client to. */
export async function POST(request: NextRequest) {
  return handle(async (db) => {
    const body = await readJson(request);
    const method = body.method as CardMethod;
    if (!METHODS.includes(method)) throw new ApiFailure(400, "invalid_method", "Mode de paiement invalide.");
    if (body.kind === "installment" && typeof body.installmentId === "string") {
      return startPayment(db, { kind: "installment", installmentId: body.installmentId, method }, request.nextUrl.origin);
    }
    if (body.kind === "topup") {
      return startPayment(db, { kind: "topup", amountDa: Number(body.amountDa), method }, request.nextUrl.origin);
    }
    throw new ApiFailure(400, "invalid_body", "Type de paiement invalide.");
  });
}
