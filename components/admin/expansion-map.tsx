"use client";

// Expansion map (docs/admin-expansion-engine.md §10.7), loaded with next/dynamic (ssr: false).
// Layers, bottom to top: potential per 250 m cell (Qist red, light → dark), current partners
// (teal dots), ranked opportunities (ink numbered pins). Selecting an opportunity draws links to the
// partners within 1 km: the cluster it would join. Tiles: OpenStreetMap (free, attribution shown).
import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import L from "leaflet";
import { CircleMarker, MapContainer, Marker, Polyline, Rectangle, TileLayer, Tooltip, useMap } from "react-leaflet";
import { MAP_COLORS } from "@/lib/expansion/map-colors";
import type { ExpansionPartner, HeatCell, Opportunity } from "@/lib/expansion/types";

const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

const { ramp: RAMP, partner: PARTNER, opportunity: OPPORTUNITY } = MAP_COLORS;

function heatColor(value: number, max: number) {
  const i = Math.min(RAMP.length - 1, Math.floor((value / Math.max(max, 1)) * RAMP.length));
  return RAMP[i];
}

function pinIcon(rank: number, selected: boolean) {
  const size = selected ? 34 : 28;
  return L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${OPPORTUNITY};border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;color:#fff;font:700 ${selected ? 14 : 12}px/1 Inter,system-ui,sans-serif">${rank}</div>`,
  });
}

function FitTo({ points, focus }: { points: [number, number][]; focus: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    map.attributionControl.setPrefix(false);
  }, [map]);
  useEffect(() => {
    if (focus) map.flyTo(focus, 15, { duration: 0.5 });
    else if (points.length) map.fitBounds(L.latLngBounds(points), { padding: [30, 30], maxZoom: 14 });
    // Refit only when the set of points changes, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, focus?.[0], focus?.[1], points.length]);
  return null;
}

export default function ExpansionMap({
  heat,
  cellM,
  partners,
  opportunities,
  category,
  selected,
  onSelect,
}: {
  heat: HeatCell[];
  cellM: number;
  partners: ExpansionPartner[];
  opportunities: Opportunity[];
  category: string | null;
  selected: Opportunity | null;
  onSelect: (o: Opportunity) => void;
}) {
  const max = Math.max(1, ...heat.map((h) => h.expectedDa));
  // Half a cell in degrees (latitude constant; longitude scaled at Algiers' latitude).
  const hLat = cellM / 2 / 111_320;
  const hLng = cellM / 2 / (111_320 * Math.cos((36.75 * Math.PI) / 180));
  const linked = new Set(selected?.partnerIds1km ?? []);
  const points: [number, number][] = [...partners.map((p) => [p.lat, p.lng] as [number, number]), ...opportunities.map((o) => [o.lat, o.lng] as [number, number])];

  return (
    <MapContainer center={[36.745, 3.07]} zoom={12} scrollWheelZoom={false} className="size-full rounded-qist-card">
      <TileLayer url={TILES} attribution={ATTRIBUTION} maxZoom={19} />
      <FitTo points={points} focus={selected ? [selected.lat, selected.lng] : null} />

      {heat.map((h) => (
        <Rectangle
          key={`${h.lat},${h.lng}`}
          bounds={[
            [h.lat - hLat, h.lng - hLng],
            [h.lat + hLat, h.lng + hLng],
          ]}
          pathOptions={{ stroke: false, fillColor: heatColor(h.expectedDa, max), fillOpacity: 0.6 }}
          interactive={false}
        />
      ))}

      {selected
        ? partners
            .filter((p) => linked.has(p.id))
            .map((p) => (
              <Polyline
                key={`link-${p.id}`}
                positions={[
                  [selected.lat, selected.lng],
                  [p.lat, p.lng],
                ]}
                pathOptions={{ color: "#282326", weight: 1.5, opacity: 0.55, dashArray: "4 4" }}
              />
            ))
        : null}

      {partners.map((p) => {
        const sameCategory = !category || p.category === category;
        return (
          <CircleMarker
            key={p.id}
            center={[p.lat, p.lng]}
            radius={sameCategory ? 7 : 5}
            pathOptions={{ color: "#ffffff", weight: 2, fillColor: PARTNER, fillOpacity: sameCategory ? 1 : 0.45 }}
          >
            <Tooltip direction="top" offset={[0, -6]}>
              {p.name} · {p.category} · {p.commune}
            </Tooltip>
          </CircleMarker>
        );
      })}

      {opportunities.map((o) => (
        <Marker
          key={`${o.category}-${o.cellId}`}
          position={[o.lat, o.lng]}
          icon={pinIcon(o.rank, selected?.cellId === o.cellId && selected.category === o.category)}
          zIndexOffset={1000 - o.rank}
          title={`#${o.rank} ${o.category} · ${o.zone}`}
          eventHandlers={{ click: () => onSelect(o) }}
        />
      ))}
    </MapContainer>
  );
}

