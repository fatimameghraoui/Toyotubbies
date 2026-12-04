import { cn } from "@/lib/utils";

/**
 * Mobile app shell: the Figma frame (390px) is the max width, fluid below.
 * Inside the app area the layout sets --qist-tabbar-h so the screen fills the space above the nav bar.
 */
export function Screen({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className="min-h-[calc(100dvh-var(--qist-tabbar-h,0px))] bg-qist-bg">
      <div
        className={cn(
          "mx-auto flex min-h-[calc(100dvh-var(--qist-tabbar-h,0px))] w-full max-w-[390px] flex-col bg-qist-bg",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}

/** Scrollable main area between the header and the bottom actions. */
export function ScreenBody({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <main className={cn("flex w-full flex-1 flex-col px-5", className)}>{children}</main>;
}

/**
 * White bottom area that stays visible at the bottom of the screen (above the nav bar in the app area).
 * Without a nav bar it keeps Figma's 20px bottom space (home indicator zone).
 */
export function BottomActions({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "sticky bottom-[var(--qist-tabbar-h,0px)] z-10 flex w-full flex-col gap-2 bg-qist-surface px-5 pt-3 pb-[var(--qist-actions-pb,max(1.25rem,env(safe-area-inset-bottom)))]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function ScreenTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="flex w-full flex-col gap-[5px]">
      <h1 className="text-[25px] leading-[32px] font-semibold text-qist-ink">{title}</h1>
      {subtitle ? <p className="text-[13px] leading-[17px] text-qist-muted">{subtitle}</p> : null}
    </div>
  );
}

export function Card({
  children,
  className,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "section" | "ul";
}) {
  return (
    <Tag
      className={cn(
        "flex w-full flex-col rounded-qist-card border border-qist-line bg-qist-surface p-3.5",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

export function Divider() {
  return <div role="separator" className="h-px w-full shrink-0 bg-qist-line" />;
}
