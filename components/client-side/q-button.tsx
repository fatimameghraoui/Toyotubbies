import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// Buttons from the Figma frames. `primary` turns into the soft pink "not ready yet" look when disabled.
export const qButtonVariants = cva(
  "inline-flex w-full items-center justify-center gap-2 rounded-qist-field font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-qist-primary-ring disabled:cursor-not-allowed",
  {
    variants: {
      variant: {
        primary:
          "bg-qist-primary text-white hover:bg-qist-link disabled:bg-qist-primary-disabled disabled:text-qist-primary-disabled-ink aria-disabled:bg-qist-primary-disabled aria-disabled:text-qist-primary-disabled-ink",
        secondary: "bg-qist-secondary text-qist-black hover:bg-qist-primary-disabled",
        outline: "border border-qist-line bg-qist-surface text-qist-link hover:bg-qist-primary-soft",
      },
      size: {
        lg: "min-h-[52px] text-[15px] leading-5",
        md: "h-[52px] text-sm leading-[18px]",
        sm: "h-[50px] text-sm leading-[18px]",
        compact: "h-12 text-[15px] leading-[21px]",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type Variants = VariantProps<typeof qButtonVariants>;

export function QButton({
  className,
  variant,
  size,
  ...props
}: React.ComponentProps<"button"> & Variants) {
  return (
    <button
      type="button"
      className={cn(qButtonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export function QButtonLink({
  className,
  variant,
  size,
  href,
  children,
}: { href: string; className?: string; children: React.ReactNode } & Variants) {
  return (
    <Link href={href} className={cn(qButtonVariants({ variant, size }), className)}>
      {children}
    </Link>
  );
}

/** Red text link used under the main button ("J’ai déjà un compte", "Quitter"...). */
export function TextLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("font-semibold text-qist-link hover:underline focus-visible:underline", className)}
    >
      {children}
    </Link>
  );
}
