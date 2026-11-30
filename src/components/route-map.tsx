"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { CircleMarker, LatLngBounds, Map as LeafletMap } from "leaflet";
import { donors, destinations } from "@/lib/demo";

type CityFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    name?: string;
    city?: string;
    state?: string;
    country?: string;
    countrycode?: string;
    osm_value?: string;
  };
};

function isCityFeature(value: unknown): value is CityFeature {
  if (!value || typeof value !== "object") return false;
  const feature = value as Partial<CityFeature>;
  const coordinates = feature.geometry?.coordinates;
  return Boolean(
    Array.isArray(coordinates) &&
      coordinates.length >= 2 &&
      typeof coordinates[0] === "number" &&
      Number.isFinite(coordinates[0]) &&
      coordinates[0] >= -180 &&
      coordinates[0] <= 180 &&
      typeof coordinates[1] === "number" &&
      Number.isFinite(coordinates[1]) &&
      coordinates[1] >= -90 &&
      coordinates[1] <= 90,
  );
}

function cityLabel(feature: CityFeature) {
  const name = feature.properties.name ?? feature.properties.city ?? "Cidade";
  const country = feature.properties.countrycode?.toLowerCase() === "br" ? "Brasil" : feature.properties.country;
  const detail = [feature.properties.state, country]
    .filter((part): part is string => Boolean(part))
    .filter((part, index, parts) => parts.indexOf(part) === index && part !== name)
    .join(" · ");
  return detail ? `${name} · ${detail}` : name;
}

export default function RouteMap({ points }: { points?: [number, number][] }) {
  const element = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const scenarioBoundsRef = useRef<LatLngBounds | null>(null);
  const focusMarkerRef = useRef<CircleMarker | null>(null);
  const cityCacheRef = useRef(new Map<string, CityFeature[]>());
  const lastSearchAtRef = useRef(0);
  const requestIdRef = useRef(0);
  const requestRef = useRef<AbortController | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [locationBusy, setLocationBusy] = useState(false);
  const [searchBusy, setSearchBusy] = useState(false);
  const [city, setCity] = useState("");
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
      }).addTo(map);
      const bounds = L.latLngBounds([]);
      for (const [locations, color] of [[donors, "#047857"], [destinations, "#b45309"]] as const) {
        for (const location of locations) {
          const [lon, lat] = location.coordinates;
          const label = document.createElement("span");
          label.textContent = location.name;
          L.circleMarker([lat, lon], { radius: 7, color: "#fff", weight: 2, fillColor: color, fillOpacity: 1 })
            .bindTooltip(label)
            .addTo(map);
          bounds.extend([lat, lon]);
        }
      }
      if (points?.length) {
        const line = L.polyline(points.map(([lon, lat]) => [lat, lon]), { color: "#047857", weight: 5 }).addTo(map);
        bounds.extend(line.getBounds());
      }
      scenarioBoundsRef.current = bounds;
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 15 });
      setMapReady(true);
    }).catch(() => {
      if (active) container.textContent = "Mapa indisponível. Consulte a lista de paradas.";
    });

    return () => {
      active = false;
      focusMarkerRef.current?.remove();
      focusMarkerRef.current = null;
      map?.remove();
      mapRef.current = null;
      leafletRef.current = null;
      scenarioBoundsRef.current = null;
    };
  }, [points]);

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
      duration: 0.35,
    });
    setMessage(`Mapa centralizado em ${label}. A coordenada não foi salva pelo LastBite.`);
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
      duration: 0.35,
    });
    setMessage("Mapa voltou ao cenário fictício de São Paulo.");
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
      <div className="rounded-2xl border border-emerald-950/10 bg-white p-3 shadow-sm sm:p-4">
        <div className="grid gap-3 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={locateMe}
              disabled={!mapReady || locationBusy || searchBusy}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span aria-hidden="true">⌖</span>
              {locationBusy ? "Localizando…" : "Usar minha localização"}
            </button>
            <button
              type="button"
              onClick={returnToScenario}
              disabled={!mapReady || locationBusy || searchBusy}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-emerald-900/20 bg-white px-4 py-2 text-sm font-semibold text-emerald-950 transition-colors hover:bg-emerald-50 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cenário de São Paulo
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
              className="min-h-11 min-w-0 rounded-xl border border-emerald-950/15 bg-white px-3 text-sm text-emerald-950 placeholder:text-emerald-950/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-700"
            />
            <button
              type="submit"
              disabled={!mapReady || searchBusy || locationBusy || city.trim().length < 2}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-lime-300 px-4 py-2 text-sm font-bold text-emerald-950 transition-colors hover:bg-lime-200 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50"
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
                    onClick={() => focusMap(result.geometry.coordinates[1], result.geometry.coordinates[0], label, 11)}
                    disabled={!mapReady}
                    className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-emerald-950/10 bg-emerald-50/70 px-3 py-2 text-left text-sm font-semibold text-emerald-950 transition-colors hover:border-emerald-800/30 hover:bg-emerald-50 active:scale-[.99] disabled:opacity-50"
                  >
                    <span className="min-w-0 break-words">{label}</span>
                    <span aria-hidden="true" className="shrink-0 text-emerald-700">↗</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div
        ref={element}
        role="region"
        aria-label="Mapa de doadores, destinos e rota"
        aria-busy={!mapReady}
        className="isolate h-72 w-full overflow-hidden rounded-2xl bg-emerald-50 shadow-sm sm:h-80 lg:h-[430px]"
      />
      <figcaption className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1 text-xs leading-5 text-emerald-950/65 sm:text-sm">
        <span>Verde: doadores · Âmbar: distribuição · Azul: localização selecionada.</span>
        <span>Locais da operação são fictícios e pertencem ao cenário de São Paulo.</span>
      </figcaption>
    </figure>
  );
}
