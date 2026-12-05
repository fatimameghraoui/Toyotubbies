// Expansion map colours, shared by the map (client-only, Leaflet) and its legend (rendered on the page).
// Qist theme. Heat: one hue (Qist red), light → dark. Partners: Qist success teal. Opportunities: ink pins
// with white numbers, so they stay readable on top of the red heat (teal vs ink: CVD ΔE 22, validator).
// The ranked list beside the map is the text equivalent of every mark.
export const MAP_COLORS = {
  ramp: ["#f6cfc9", "#eb9f97", "#da6467", "#c42b37", "#8f1f2a"],
  partner: "#0e6f62",
  opportunity: "#282326",
} as const;
