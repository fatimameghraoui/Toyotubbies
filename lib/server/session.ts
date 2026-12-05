// Which client the browser is using. No custom auth (hackathon rule): sign-up or "J'ai déjà un compte"
// stores the client id in an httpOnly cookie; without a cookie the app opens the synthetic demo client.
// Before any real data this must be replaced by a prebuilt auth provider with OTP verification.
import { cookies } from "next/headers";
import { demoClient } from "@/lib/mock/client-side";

export const CLIENT_COOKIE = "qist_client";
const CLIENT_ID_RE = /^(demo-amina|cli-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

export const isDemoClient = (id: string) => id === demoClient.id;

export async function currentClientId(): Promise<string> {
  const value = (await cookies()).get(CLIENT_COOKIE)?.value;
  return value && CLIENT_ID_RE.test(value) ? value : demoClient.id;
}

export async function setCurrentClient(id: string) {
  (await cookies()).set(CLIENT_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearCurrentClient() {
  (await cookies()).delete(CLIENT_COOKIE);
}
