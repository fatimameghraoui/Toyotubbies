"use client";

// Leaflet map of partner stores. Loaded with next/dynamic (ssr: false) because Leaflet needs `window`.
// Tiles: OpenStreetMap standard (free, attribution required), softened in CSS (.qist-tiles) to match
// the pastel reference. Heavy production traffic would need a commercial tile provider.
import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import type { StoreWithDistance } from "@/lib/mock/stores";

type LatLng = { lat: number; lng: number };

const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

/** Keeps the attribution visible: the bottom of the map is covered by the search card. */
function AttributionTopRight() {
  const map = useMap();
  useEffect(() => {
    map.attributionControl.setPosition("topright");
    map.attributionControl.setPrefix(false);
  }, [map]);
  return null;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** Round pin with the store initial; the selected store is bigger and shows its name. */
function storeIcon(store: StoreWithDistance, selected: boolean, hasPlan: boolean) {
  const size = selected ? 40 : 32;
  const html = `
    <div class="qist-pin${selected ? " qist-pin--selected" : ""}${hasPlan ? " qist-pin--plan" : ""}" style="width:${size}px;height:${size}px">
      <span>${escapeHtml(store.name.charAt(0))}</span>
    </div>
    ${selected ? `<div class="qist-pin-label">${escapeHtml(store.name)}</div>` : ""}`;
  return L.divIcon({ html, className: "qist-pin-wrap", iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
}

const meIcon = L.divIcon({
  html: '<div class="qist-me"><div class="qist-me-pulse"></div><div class="qist-me-dot"></div></div>',
  className: "qist-pin-wrap",
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

function FlyTo({ target, zoom }: { target: LatLng; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo([target.lat, target.lng], zoom, { duration: 0.6 });
  }, [map, target.lat, target.lng, zoom]);
  return null;
}

export default function StoreMap({
  stores,
  position,
  selectedId,
  planStoreIds,
  focus,
  onSelect,
}: {
  stores: StoreWithDistance[];
  position: LatLng;
  selectedId: string | null;
  planStoreIds: string[];
  /** Where the map should be centred (changes when a store is picked or the user recentres). */
  focus: { target: LatLng; zoom: number };
  onSelect: (id: string) => void;
}) {
  return (
    <MapContainer
      center={[position.lat, position.lng]}
      zoom={12}
      zoomControl={false}
      attributionControl
      className="size-full"
    >
      <TileLayer url={TILES} attribution={ATTRIBUTION} maxZoom={19} className="qist-tiles" />
      <AttributionTopRight />
      <FlyTo target={focus.target} zoom={focus.zoom} />
      <Marker position={[position.lat, position.lng]} icon={meIcon} interactive={false} keyboard={false} />
      {stores.map((s) => (
        <Marker
          key={s.id}
          position={[s.lat, s.lng]}
          icon={storeIcon(s, s.id === selectedId, planStoreIds.includes(s.id))}
          title={s.name}
          zIndexOffset={s.id === selectedId ? 1000 : 0}
          eventHandlers={{ click: () => onSelect(s.id) }}
        />
      ))}
    </MapContainer>
  );
}
