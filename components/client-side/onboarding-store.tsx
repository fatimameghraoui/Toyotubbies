"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { IncomeBracket } from "@/lib/client-side/eligibility";
import type { Wilaya } from "@/lib/mock/wilayas";

export type IdDocType = "cnib" | "permis" | "passeport";
export type JobSituation = "salarie" | "independant" | "etudiant" | "retraite" | "autre";

export type OnboardingData = {
  phoneDigits: string;
  lastName: string;
  firstName: string;
  birthDate: string;
  birthPlace: string;
  wilaya: Wilaya | null;
  commune: string;
  address: string;
  idType: IdDocType;
  idFrontName: string;
  idBackName: string;
  nin: string;
  selfieVerified: boolean;
  situation: JobSituation;
  incomeBracket: IncomeBracket;
  incomeProof: boolean;
  ongoingMonthlyDa: number;
};

// Defaults reproduce the Figma demo (synthetic person) so any screen can be opened directly.
const DEFAULTS: OnboardingData = {
  phoneDigits: "",
  lastName: "",
  firstName: "",
  birthDate: "",
  birthPlace: "",
  wilaya: null,
  commune: "",
  address: "",
  idType: "cnib",
  idFrontName: "",
  idBackName: "",
  nin: "",
  selfieVerified: false,
  situation: "salarie",
  incomeBracket: "30to60",
  incomeProof: false,
  // Declared by the client on the income screen; a new client starts with none.
  ongoingMonthlyDa: 0,
};

const STORAGE_KEY = "qist-onboarding-demo";

type Store = {
  data: OnboardingData;
  update: (patch: Partial<OnboardingData>) => void;
};

const OnboardingContext = createContext<Store | null>(null);

export function OnboardingProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<OnboardingData>(DEFAULTS);

  // Restore after a refresh during the demo. Storage can be unavailable: then we just keep defaults.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from storage after hydration
      if (raw) setData({ ...DEFAULTS, ...(JSON.parse(raw) as Partial<OnboardingData>) });
    } catch {
      /* ignore */
    }
  }, []);

  const update = useCallback((patch: Partial<OnboardingData>) => {
    setData((prev) => {
      const next = { ...prev, ...patch };
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const value = useMemo(() => ({ data, update }), [data, update]);
  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

export function useOnboarding(): Store {
  const store = useContext(OnboardingContext);
  if (!store) throw new Error("useOnboarding must be used inside <OnboardingProvider>");
  return store;
}
