"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { CircleMarker, LatLngBounds, Map as LeafletMap, Polyline } from "leaflet";
import { donors, destinations } from "@/lib/demo";

import { bauru, type HelpArea } from "@/lib/public-help";
import { PublicHelpLayer } from "./public-help-layer";
import { cityLabel, isCityFeature, type CityFeature } from "./route-map-city";

export default function RouteMap({ points, publicOnly = false }: { points?: [number, number][]; publicOnly?: boolean }) {
  const element = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const scenarioBoundsRef = useRef<LatLngBounds | null>(null);
  const focusMarkerRef = useRef<CircleMarker | null>(null);
  const cityCacheRef = useRef(new Map<string, CityFeature[]>());
  const lastSearchAtRef = useRef(0);
  const requestIdRef = useRef(0);
  const requestRef = useRef<AbortController | null>(null);
  const routeLayer = useRef<Polyline | null>(null);
  const [tilesFailed, setTilesFailed] = useState(false);
  const [mapStatus, setMapStatus] = useState<"loading" | "ready" | "error">("loading");
  const mapReady = mapStatus === "ready";
  const [locationBusy, setLocationBusy] = useState(false);
  const [searchBusy, setSearchBusy] = useState(false);
  const [city, setCity] = useState("");
  const [helpArea, setHelpArea] = useState<HelpArea | null>(publicOnly ? bauru : null);
  const [results, setResults] = useState<CityFeature[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const container = element.current;
    if (!container) return;
    let active = true;
    let map: LeafletMap | undefined;

    void import("leaflet").then((L) => {
      if (!active) return;
      leafletRef.current = L;
      map = L.map(container, { scrollWheelZoom: false, maxZoom: 17 });
      mapRef.current = map;
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).on("tileerror", () => setTilesFailed(true))
        .on("tileload", () => setTilesFailed(false))
        .addTo(map);
      const bounds = L.latLngBounds([]);
      if (publicOnly) bounds.extend([bauru.lat, bauru.lon]);
      for (const [locations, symbol, kind] of [[donors, "D", "Doador"], [destinations, "P", "Ponto de distribuição"]] as const) {
        for (const location of publicOnly ? [] : locations) {
          const [lon, lat] = location.coordinates;
          const label = document.createElement("span");
          label.textContent = `${kind}: ${location.name}`;
          const marker = document.createElement("span");
          marker.textContent = symbol;
          L.marker([lat, lon], {
            title: label.textContent,
            icon: L.divIcon({ className: `map-pin map-pin-${symbol.toLowerCase()}`, html: marker, iconSize: [24, 24] }),
          }).bindTooltip(label).addTo(map);
          bounds.extend([lat, lon]);
        }
      }
      scenarioBoundsRef.current = bounds;
      if (publicOnly) map.setView([bauru.lat, bauru.lon], 12);
      else map.fitBounds(bounds, { padding: [32, 32], maxZoom: 15, animate: false });
      setMapStatus("ready");
    }).catch(() => {
      if (active) setMapStatus("error");
    });

    return () => {
      active = false;
      focusMarkerRef.current?.remove();
      focusMarkerRef.current = null;
      routeLayer.current = null;
      map?.remove();
      mapRef.current = null;
      leafletRef.current = null;
      scenarioBoundsRef.current = null;
    };
  }, [publicOnly]);

  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!mapReady || !map || !L) return;
    routeLayer.current?.remove();
    routeLayer.current = points?.length
      ? L.polyline(points.map(([lon, lat]) => [lat, lon]), { color: "#095ca5", weight: 5 }).addTo(map)
      : null;
  }, [mapReady, points]);

  useEffect(() => () => {
    requestIdRef.current += 1;
    requestRef.current?.abort();
  }, []);

  function focusMap(lat: number, lon: number, label: string, zoom: number) {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L) {
      setMessage("O mapa ainda está carregando. Tente novamente em instantes.");
      return;
    }

    focusMarkerRef.current?.remove();
    const tooltip = document.createElement("span");
    tooltip.textContent = label;
    focusMarkerRef.current = L.circleMarker([lat, lon], {
      radius: 9,
      color: "#fff",
      weight: 3,
      fillColor: "#2563eb",
      fillOpacity: 1,
    })
      .bindTooltip(tooltip, { permanent: true, direction: "top", offset: [0, -8], opacity: 0.95 })
      .addTo(map);
    map.setView([lat, lon], zoom, {
      animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      duration: 0.22,
    });
    setMessage(`Mapa centralizado em ${label}.`);
  }

  function locateMe() {
    if (!navigator.geolocation) {
      setMessage("Este navegador não oferece localização. Pesquise uma cidade ou volte ao cenário de São Paulo.");
      return;
    }

    setLocationBusy(true);
    setMessage("Aguardando a permissão e a localização do navegador…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocationBusy(false);
        setHelpArea(null);
        focusMap(coords.latitude, coords.longitude, "Sua localização", 13);
      },
      (error) => {
        setLocationBusy(false);
        if (error.code === error.PERMISSION_DENIED) {
          setMessage("A permissão de localização não foi concedida. Você ainda pode pesquisar uma cidade.");
        } else if (error.code === error.TIMEOUT) {
          setMessage("A localização demorou mais do que o esperado. Tente novamente ou pesquise uma cidade.");
        } else {
          setMessage("Não foi possível determinar sua localização. Pesquise uma cidade ou volte ao cenário de São Paulo.");
        }
      },
      { enableHighAccuracy: false, maximumAge: 300_000, timeout: 10_000 },
    );
  }

  function returnToScenario() {
    const map = mapRef.current;
    const bounds = scenarioBoundsRef.current;
    if (!map || !bounds) return;
    focusMarkerRef.current?.remove();
    focusMarkerRef.current = null;
    map.fitBounds(bounds, {
      padding: [32, 32],
      maxZoom: 15,
      animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      duration: 0.22,
    });
    setHelpArea(publicOnly ? { ...bauru } : null);
    if (publicOnly) map.setView([bauru.lat, bauru.lon], 12);
    setMessage(publicOnly ? "Mapa voltou para Bauru." : "Mapa voltou ao cenário de São Paulo.");
  }

  function searchCity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = city.trim();
    if (query.length < 2 || searchBusy) return;

    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    const requestId = ++requestIdRef.current;
    const key = query.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
    setSearchBusy(true);
    setResults([]);
    setMessage("Pesquisando cidades no Brasil…");

    void (async () => {
      try {
        let features = cityCacheRef.current.get(key);
        if (!features) {
          const waitMs = Math.max(0, 1_100 - (Date.now() - lastSearchAtRef.current));
          if (waitMs) await new Promise((resolve) => window.setTimeout(resolve, waitMs));
          if (controller.signal.aborted) return;
          lastSearchAtRef.current = Date.now();

          const url = new URL("https://photon.komoot.io/api/");
          url.searchParams.set("q", query);
          url.searchParams.set("countrycode", "BR");
          url.searchParams.set("limit", "5");
          url.searchParams.append("layer", "city");
          url.searchParams.append("layer", "locality");

          const timeout = window.setTimeout(() => controller.abort(), 7_000);
          let response: Response;
          try {
            response = await fetch(url, { signal: controller.signal });
          } finally {
            window.clearTimeout(timeout);
          }
          if (!response.ok) throw new Error("Busca indisponível");
          const payload: unknown = await response.json();
          const items = payload && typeof payload === "object" && "features" in payload && Array.isArray(payload.features)
            ? payload.features.filter(isCityFeature)
            : [];
          const cityTypes = new Set(["municipality", "city", "town"]);
          features = items.filter((item) => {
            const type = item.properties.osm_value?.toLowerCase();
            return item.properties.countrycode?.toLowerCase() === "br" && (!type || cityTypes.has(type));
          });
          if (features.length > 0) cityCacheRef.current.set(key, features);
        }

        if (requestId !== requestIdRef.current) return;
        setResults(features);
        setMessage(features.length
          ? `${features.length} resultado${features.length === 1 ? "" : "s"} encontrado${features.length === 1 ? "" : "s"}. Escolha uma cidade para centralizar o mapa.`
          : "Nenhuma cidade encontrada. Tente incluir o estado, por exemplo: Campinas, SP.");
      } catch {
        if (requestId === requestIdRef.current) {
          setMessage("A busca de cidades está indisponível. Tente novamente ou volte ao cenário fictício de São Paulo.");
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setSearchBusy(false);
          requestRef.current = null;
        }
      }
    })();
  }

  return (
    <figure className="space-y-3">
      <div className="map-frame">
        <div ref={element} role="region" aria-label={publicOnly ? "Mapa público de locais de ajuda no Brasil" : "Mapa de doadores, destinos e rota"} aria-busy={mapStatus === "loading"} className="map-canvas" />
        {!mapReady && <p className="map-notice" role="status">{mapStatus === "loading" ? "Carregando mapa…" : "Mapa indisponível. Consulte a lista de paradas."}</p>}
      </div>
      <figcaption className="map-legend">
        {helpArea ? "Locais públicos de ajuda · Marcador +" : publicOnly ? "Escolha uma cidade para consultar locais públicos de ajuda." : "Cenário de São Paulo · D: doador fictício · P: destino fictício"}
        {tilesFailed && <p role="status">Falha ao carregar o mapa de fundo. Consulte as paradas para acompanhar a rota.</p>}
      </figcaption>
      <details className="disclosure map-tools" open={publicOnly || undefined}>
        <summary>Explorar mapa</summary>
        <div className="grid gap-3 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={locateMe}
              disabled={!mapReady || locationBusy || searchBusy}
              className="btn btn-secondary"
            >
              <span aria-hidden="true">⌖</span>
              {locationBusy ? "Localizando…" : "Usar minha localização"}
            </button>
            <button
              type="button"
              onClick={returnToScenario}
              disabled={!mapReady || locationBusy || searchBusy}
              className="btn btn-secondary"
            >
              {publicOnly ? "Voltar para Bauru" : "Voltar ao cenário de São Paulo"}
            </button>
          </div>

          <form onSubmit={searchCity} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]" aria-busy={searchBusy}>
            <label className="sr-only" htmlFor="route-map-city">Buscar cidade no Brasil</label>
            <input
              id="route-map-city"
              name="city"
              type="search"
              autoComplete="off"
              maxLength={100}
              minLength={2}
              required
              value={city}
              onChange={(event) => setCity(event.target.value)}
              placeholder="Buscar cidade (ex.: Campinas, SP)…"
              className="map-search"
            />
            <button
              type="submit"
              disabled={!mapReady || searchBusy || locationBusy || city.trim().length < 2}
              className="btn btn-secondary"
            >
              {searchBusy ? "Buscando…" : "Buscar cidade"}
              <span aria-hidden="true">⌕</span>
            </button>
          </form>
        </div>

        <p className="mt-3 text-xs leading-5 text-emerald-950/65">
          O LastBite não salva sua coordenada. Para desenhar a área, o navegador solicita mapas ao OpenStreetMap; a busca envia o nome da cidade ao <a className="font-semibold underline underline-offset-2" href="https://photon.komoot.io/" target="_blank" rel="noreferrer">Photon</a>.
        </p>
        <p role="status" aria-live="polite" aria-atomic="true" className="mt-2 min-h-5 text-sm font-medium text-emerald-900">
          {message}
        </p>

        {results.length > 0 && (
          <ul aria-label="Resultados de cidades" className="mt-2 grid gap-2 sm:grid-cols-2">
            {results.map((result, index) => {
              const label = cityLabel(result);
              return (
                <li key={`${label}-${index}`}>
                  <button
                    type="button"
                    onClick={() => {
                      const [lon, lat] = result.geometry.coordinates;
                      focusMap(lat, lon, label, 12);
                      setHelpArea({ lat, lon, name: label });
                    }}
                    disabled={!mapReady}
                    className="btn btn-secondary w-full justify-between text-left"
                  >
                    <span className="min-w-0 break-words">{label}</span>
                    <span aria-hidden="true" className="shrink-0 text-emerald-700">↗</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </details>
      {helpArea && <PublicHelpLayer area={helpArea} followMap={publicOnly} mapRef={mapRef} leafletRef={leafletRef} mapReady={mapReady} />}
    </figure>
  );
}
