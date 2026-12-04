import { DemoEntryLink } from "@/components/client-side/demo-entry-link";
import { QIcon } from "@/components/client-side/icon";
import { QButtonLink, TextLink } from "@/components/client-side/q-button";
import { BottomActions, Screen } from "@/components/client-side/screen";
import { copy } from "@/lib/client-side/copy";

// Figma: 01 · Bienvenue (21:5939)
const t = copy.welcome;

const BULLETS = [
  { icon: "welcome-shield", text: t.bulletFees },
  { icon: "welcome-check", text: t.bulletCard },
  { icon: "welcome-calendar", text: t.bulletTerms },
] as const;

export default function WelcomePage() {
  return (
    <Screen className="justify-between">
      <main className="flex w-full flex-col gap-4 px-5 pt-[18.5px] pb-3">
        <section className="flex min-h-[332px] w-full flex-col gap-4 overflow-hidden rounded-qist-hero bg-qist-hero p-5">
          <div className="flex w-full items-center gap-2">
            <p className="flex-1 text-[26px] leading-[35px] font-semibold text-qist-hero-ink">{t.wordmark}</p>
            <span className="rounded-full bg-qist-surface px-2.5 py-1 text-xs leading-4 font-medium text-qist-brand-deep">
              {t.language}
            </span>
          </div>
          <QIcon
            name="welcome-artwork"
            width={310}
            height={238}
            className="mx-auto h-auto! w-full! max-w-[310px]"
          />
        </section>

        <section className="flex w-full flex-col items-start gap-3">
          <p className="rounded-full bg-qist-primary-soft px-2.5 py-1 text-xs leading-4 font-medium text-qist-eyebrow">
            {t.eyebrow}
          </p>
          <h1 className="text-[29px] leading-[39px] font-semibold text-qist-ink">
            {t.titleLine1}
            <br />
            {t.titleLine2}
          </h1>
          <ul className="flex w-full flex-col gap-3">
            {BULLETS.map((b) => (
              <li key={b.icon} className="flex items-center gap-3">
                <span className="flex size-[29px] shrink-0 items-center justify-center rounded-full bg-qist-primary-soft">
                  <QIcon name={b.icon} size={18} />
                </span>
                <span className="text-sm leading-[19px] font-medium text-qist-ink">{b.text}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <BottomActions className="items-center">
        <DemoEntryLink>{t.demo}</DemoEntryLink>
        <QButtonLink href="/client-side/inscription/telephone" size="lg">
          {t.createAccount}
        </QButtonLink>
        <TextLink href="/client-side/inscription/telephone?mode=connexion" className="text-sm leading-[19px]">
          {t.haveAccount}
        </TextLink>
      </BottomActions>
    </Screen>
  );
}
