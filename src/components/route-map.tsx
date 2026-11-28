"use client";

import { useEffect, useRef } from "react";
import { donors, destinations } from "@/lib/demo";

export default function RouteMap({ points }: { points?: [number, number][] }) {
  const element = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = element.current;
    if (!container) return;
    let active = true;
    let dispose: (() => void) | undefined;
    void import("leaflet").then((L) => {
      if (!active) return;
      const map = L.map(container, { scrollWheelZoom: false, maxZoom: 17 });
      dispose = () => map.remove();
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      const bounds = L.latLngBounds([]);
      for (const [locations, color] of [[donors, "#047857"], [destinations, "#b45309"]] as const) {
        for (const location of locations) {
          const [lon, lat] = location.coordinates;
          const label = document.createElement("span");
          label.textContent = location.name;
          L.circleMarker([lat, lon], { radius: 7, color: "#fff", weight: 2, fillColor: color, fillOpacity: 1 })
            .bindTooltip(label).addTo(map);
          bounds.extend([lat, lon]);
        }
      }
      if (points?.length) {
        const line = L.polyline(points.map(([lon, lat]) => [lat, lon]), { color: "#047857", weight: 5 }).addTo(map);
        map.fitBounds(line.getBounds(), { padding: [45, 45], maxZoom: 16 });
      } else {
        map.fitBounds(bounds, { padding: [30, 30] });
      }
    }).catch(() => { if (active) container.textContent = "Mapa indisponível. Consulte a lista de paradas."; });
    return () => { active = false; dispose?.(); };
  }, [points]);

  return <figure>
    <div ref={element} role="region" aria-label="Mapa de doadores, destinos e rota" className="isolate h-80 w-full rounded-xl bg-emerald-50" />
    <figcaption className="mt-2 text-sm">Verde indica doadores. Âmbar indica pontos de distribuição. Os locais são sintéticos.</figcaption>
  </figure>;
}
