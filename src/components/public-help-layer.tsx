"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import { bauruDirectory, helpAreaCoordinates, localHelpPoints, type HelpArea, type HelpPoint } from "@/lib/public-help";

const filters = ["Todos", "Banco de alimentos", "Cozinha comunitária", "Programa de doação de alimentos", "Assistência social", "Organização social"];

export function PublicHelpLayer({ area, mapRef, leafletRef, mapReady, followMap }: {
  area: HelpArea;
  mapRef: RefObject<LeafletMap | null>;
  leafletRef: RefObject<typeof import("leaflet") | null>;
  mapReady: boolean;
  followMap: boolean;
}) {
  const [viewport, setViewport] = useState<{ city: HelpArea; area: HelpArea }>();
  const [filter, setFilter] = useState("Todos");
  const [term, setTerm] = useState("");
  const [result, setResult] = useState<{ key: string; places: HelpPoint[]; status: "ready" | "partial" | "error" }>();
  const [attempt, setAttempt] = useState(0);
  const markers = useRef(new Map<string, Marker>());
  const selected = viewport?.city === area ? viewport.area : area;
  const { lat, lon, name } = selected;
  const requestKey = `${lat},${lon}:${attempt}`;
  const current = result?.key === requestKey ? result : undefined;
  const status = current?.status ?? "loading";
  const local = useMemo(() => localHelpPoints(selected), [selected]);
  const matching = useMemo(() => [...new Map([...(current?.places ?? []), ...local].map((point) => [point.id, point])).values()].filter((point) => {
    const matchesType = filter === "Todos" || filter === point.category;
    const description = `${point.name} ${point.address ?? ""}`.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR");
    const query = term.trim().normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR");
    return matchesType && description.includes(query);
  }), [local, current, filter, term]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !followMap) return;
    let timeout: number | undefined;
    const onMove = () => {
      window.clearTimeout(timeout);
      if (map.getZoom() < 10) return;
      timeout = window.setTimeout(() => {
        const center = map.getCenter();
        if (map.distance([lat, lon], center) < 4000) return;
        const next = { lat: Number(center.lat.toFixed(2)), lon: Number(center.lng.toFixed(2)) };
        if (!helpAreaCoordinates.safeParse(next).success) return;
        setViewport({ city: area, area: { ...next, name: "Área visível" } });
      }, 450);
    };
    map.on("moveend", onMove);
    return () => {
      window.clearTimeout(timeout);
      map.off("moveend", onMove);
    };
  }, [area, followMap, lat, lon, mapReady, mapRef]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ lat: String(lat), lon: String(lon) });
    void fetch(`/api/public-help?${params}`, { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error();
      const directory: { places: HelpPoint[]; partial: boolean } = await response.json();
      if (!controller.signal.aborted) {
        setResult({ key: requestKey, places: directory.places, status: directory.partial ? "partial" : "ready" });
      }
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ key: requestKey, places: [], status: "error" });
    });
    return () => controller.abort();
  }, [lat, lon, requestKey]);

  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L || !mapReady) return;
    const markerIndex = markers.current;
    const layer = L.layerGroup().addTo(map);
    for (const point of matching) {
      const label = document.createElement("span");
      label.textContent = point.name;
      const marker = L.marker([point.lat, point.lon], {
        title: point.name, alt: point.name,
        icon: L.divIcon({ className: "map-pin map-pin-help", html: "+", iconSize: [26, 26] }),
      }).bindPopup(label).addTo(layer);
      marker.getElement()?.setAttribute("aria-label", point.name);
      markerIndex.set(point.id, marker);
    }
    return () => {
      layer.remove();
      markerIndex.clear();
    };
  }, [matching, mapRef, leafletRef, mapReady]);

  return (
    <section className="public-help-list" aria-label="Locais públicos de ajuda">
      <h3>{name === "Área visível" ? "Locais de ajuda na área visível" : `Locais públicos de ajuda em ${name}`}</h3>
      <div className="action-row public-help-filters">
        <label className="field">Tipo de local<select value={filter} onChange={(event) => setFilter(event.target.value)}>
          {filters.map((value) => <option key={value}>{value}</option>)}
        </select></label>
        <label className="field">Filtrar por nome ou endereço<input type="search" value={term} onChange={(event) => setTerm(event.target.value)} /></label>
      </div>
      <p>Consulte a fonte para saber o atendimento e os horários de cada local.</p>
      <p role="status">
        {status === "loading" && "Buscando locais públicos no OpenStreetMap…"}
        {status === "error" && "Consulta ao OpenStreetMap indisponível no momento."}
        {status === "partial" && "Algumas categorias ficaram indisponíveis. Os resultados recebidos aparecem abaixo."}
        {status === "ready" && (matching.length ? `${matching.length} locais encontrados.` : "Nenhum local encontrado com estes filtros nesta área.")}
      </p>
      <button type="button" className="btn btn-secondary public-help-refresh" disabled={status === "loading"} onClick={() => setAttempt((value) => value + 1)}>{status === "error" ? "Tentar novamente" : "Atualizar locais"}</button>
      {matching.length > 0 && <ul>
        {matching.map((point) => <li key={point.id}>
          <strong>{point.name}</strong>
          <span>{point.category}{point.address && ` · ${point.address}`}</span>
          <div className="action-row">
            <button type="button" className="btn btn-secondary" disabled={!mapReady} aria-label={`Mostrar ${point.name} no mapa`} onClick={() => {
              mapRef.current?.setView([point.lat, point.lon], 15, { animate: false });
              markers.current.get(point.id)?.openPopup();
            }}>Mostrar no mapa</button>
            <a className="btn btn-secondary" href={point.source} target="_blank" rel="noreferrer" aria-label={`Consultar fonte de ${point.name}`}>Consultar fonte</a>
          </div>
        </li>)}
      </ul>}
      {local.some((point) => point.source === bauruDirectory) && (
        <p><a className="font-semibold underline underline-offset-2" href={bauruDirectory} target="_blank" rel="noreferrer">Ver o cadastro municipal completo de Bauru</a></p>
      )}
      <p className="map-legend">Locais de consulta pública. Confirme com a instituição antes de encaminhar alimentos.</p>
    </section>
  );
}
