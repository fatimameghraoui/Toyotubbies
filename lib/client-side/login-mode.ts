"use client";

import { useSyncExternalStore } from "react";

// "J’ai déjà un compte" reuses the phone + code screens with ?mode=connexion: after the code the
// client goes straight to the app instead of the signup steps. Read from the URL on the client only
// (no Suspense boundary needed; the server render shows the signup variant).
const subscribe = () => () => {};

export function useLoginMode(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get("mode") === "connexion",
    () => false,
  );
}
