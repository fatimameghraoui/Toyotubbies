import { OnboardingProvider } from "@/components/client-side/onboarding-store";

export default function InscriptionLayout({ children }: LayoutProps<"/client-side/inscription">) {
  return <OnboardingProvider>{children}</OnboardingProvider>;
}
