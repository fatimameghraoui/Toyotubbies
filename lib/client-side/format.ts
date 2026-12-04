/** "12400" -> "12 400 DA" (French thin spacing, as in Figma). */
export function formatDa(amount: number): string {
  return `${formatNumber(amount)} DA`;
}

export function formatNumber(amount: number): string {
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 })
    .format(amount)
    .replace(/ | /g, " ");
}

/** "0555123421" or "555123421" -> "+213 5•• •• •• 21" */
export function maskPhone(digits: string): string {
  const d = digits.replace(/\D/g, "").replace(/^0/, "");
  if (d.length < 3) return "+213 5•• •• •• 21";
  return `+213 ${d[0]}•• •• •• ${d.slice(-2)}`;
}

export function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
