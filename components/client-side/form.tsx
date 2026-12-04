"use client";

import { cn } from "@/lib/utils";

/** Label + white rounded input (Figma "· champ"). */
export function TextField({
  label,
  id,
  className,
  ...inputProps
}: { label: string; id: string } & React.ComponentProps<"input">) {
  return (
    <div className="flex w-full flex-col gap-1">
      <label htmlFor={id} className="text-xs leading-4 font-medium text-qist-muted">
        {label}
      </label>
      <input
        id={id}
        className={cn(
          "h-11 w-full rounded-qist-field border border-qist-line bg-qist-surface px-3 text-sm leading-[18px] text-qist-ink placeholder:text-qist-muted outline-none focus:border-qist-primary",
          className,
        )}
        {...inputProps}
      />
    </div>
  );
}

/** Row with a ● / ○ radio on the end side (document type, income bracket, wilaya). */
export function OptionRow({
  label,
  selected,
  onSelect,
  name,
  value,
  className,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
  name: string;
  value: string;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "flex h-12 w-full cursor-pointer items-center justify-between rounded-qist-field border p-3 has-focus-visible:ring-3 has-focus-visible:ring-qist-primary-ring",
        selected
          ? "border-qist-primary bg-qist-primary-soft font-semibold"
          : "border-qist-line bg-qist-surface font-medium",
        className,
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={selected}
        onChange={onSelect}
        className="sr-only"
      />
      <span className="text-sm leading-[18px] text-qist-ink">{label}</span>
      <RadioGlyph selected={selected} />
    </label>
  );
}

export function RadioGlyph({ selected }: { selected: boolean }) {
  return (
    // Figma "○ / ●" glyph: 11.5px circle, 1.5px stroke, centred in a 14×20 slot (drawn in CSS so it
    // does not depend on the system fallback font).
    <span aria-hidden className="flex h-5 w-3.5 shrink-0 items-center justify-center">
      <span
        className={cn("size-[11.5px] rounded-full border-[1.5px] border-qist-link", selected && "bg-qist-link")}
      />
    </span>
  );
}

/** Pill filter / choice chip. */
export function Chip({
  label,
  selected,
  onClick,
  size = "md",
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  size?: "sm" | "md";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "shrink-0 rounded-full border whitespace-nowrap focus-visible:ring-3 focus-visible:ring-qist-primary-ring",
        size === "md"
          ? "px-[11px] py-2 text-xs leading-4 font-medium"
          : "px-[9px] py-[7px] text-[11px] leading-[15px] font-semibold",
        selected
          ? "border-qist-primary bg-qist-primary-soft text-qist-link"
          : "border-qist-line bg-qist-surface text-qist-muted",
      )}
    >
      {label}
    </button>
  );
}
