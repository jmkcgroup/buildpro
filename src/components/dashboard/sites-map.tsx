"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet";
import { latLngBounds, type CircleMarker as LeafletCircleMarker } from "leaflet";
import type { SiteSummary } from "@/types";
import { healthMeta } from "@/lib/health";
import { getTheme, subscribeTheme } from "@/lib/theme";

const TILES = {
  light: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
  dark: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
};
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>';

type Props = {
  sites: SiteSummary[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

// sites-overview.tsx isse dynamic import karta hai (Leaflet sirf browser mein chalta hai).
export default function SitesMap({ sites, selectedId, onSelect }: Props) {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => "light" as const);
  const markers = useRef<Record<string, LeafletCircleMarker | null>>({});

  return (
    <MapContainer
      center={[18.55, 73.85]}
      zoom={11}
      scrollWheelZoom={false}
      className="h-full w-full"
    >
      <TileLayer url={TILES[theme]} attribution={ATTRIBUTION} />
      {sites.map((site) => {
        const meta = healthMeta[site.health];
        const selected = site.id === selectedId;
        return (
          <CircleMarker
            key={site.id}
            ref={(m) => {
              markers.current[site.id] = m;
            }}
            center={[site.lat, site.lng]}
            radius={selected ? 11 : 8}
            pathOptions={{ color: "#fff", weight: 2, fillColor: meta.color, fillOpacity: 1 }}
            eventHandlers={{ click: () => onSelect(site.id) }}
          >
            <Popup>
              <p className="font-semibold">{site.name}</p>
              <p className="text-xs text-muted">{site.area} · {site.stage}</p>
              <p className="mt-1 text-xs">
                Progress <span className="font-semibold">{site.progress}%</span> ·{" "}
                <span style={{ color: meta.color }}>{meta.label}</span>
              </p>
            </Popup>
          </CircleMarker>
        );
      })}
      <MapController sites={sites} selectedId={selectedId} markers={markers} />
    </MapContainer>
  );
}

// Selected site par zoom + popup; filter badalne par saare pins fit karta hai.
function MapController({
  sites,
  selectedId,
  markers,
}: {
  sites: SiteSummary[];
  selectedId: string | null;
  markers: React.RefObject<Record<string, LeafletCircleMarker | null>>;
}) {
  const map = useMap();

  useEffect(() => {
    if (selectedId) {
      const site = sites.find((s) => s.id === selectedId);
      if (!site) return;
      map.flyTo([site.lat, site.lng], 13, { duration: 0.8 });
      markers.current[selectedId]?.openPopup();
    } else if (sites.length) {
      map.closePopup();
      map.flyToBounds(latLngBounds(sites.map((s) => [s.lat, s.lng])), { padding: [30, 30], duration: 0.6 });
    }
  }, [map, sites, selectedId, markers]);

  return null;
}
