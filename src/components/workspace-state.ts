import { useEffect, useState, useSyncExternalStore } from "react";
import { donors, type Donation, type DonationInput } from "@/lib/demo";
import type { RouteEstimate } from "@/lib/osrm";

export type PlannedRoute = RouteEstimate & {
  destination: string;
  dropoffAt: string;
  stops: { action: string; name: string; lotId?: string | null; lotIds?: string[] }[];
};

export type Lot = Donation & {
  id: string;
  createdAt?: number;
  deliveredAt?: number;
  persistedId?: string;
  route?: PlannedRoute;
  delivered?: boolean;
};

export const storageKey = "lastbite:lots";
const scenarioKey = "lastbite:scenario";
export const emptyLots = "[]";

export const timeFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  hour: "2-digit",
  minute: "2-digit",
});

export const subscribeToHydration = () => () => {};

export function subscribeLots(listener: () => void) {
  window.addEventListener(storageKey, listener);
  return () => window.removeEventListener(storageKey, listener);
}

export function saveLots(lots: Lot[]) {
  sessionStorage.setItem(storageKey, JSON.stringify(lots));
  window.dispatchEvent(new Event(storageKey));
}

export function activeScenario(lots: Lot[]) {
  return sessionStorage.getItem(scenarioKey) ?? lots[0]?.scenarioId;
}

export function saveScenario(scenario: string, lots: Lot[]) {
  sessionStorage.setItem(scenarioKey, scenario);
  saveLots(lots);
}

export async function fetchScenario(scenario: string): Promise<Lot[]> {
  const response = await fetch(`/api/routes?scenario=${encodeURIComponent(scenario)}`, { cache: "no-store" });
  if (!response.ok) throw new Error("Cenário indisponível. Confira o código e tente novamente.");
  const lots: Lot[] = await response.json();
  if (!lots.length) throw new Error("Nenhum lote disponível para este cenário.");
  return lots;
}

export function useLots(): Lot[] {
  const snapshot = useSyncExternalStore(
    subscribeLots,
    () => sessionStorage.getItem(storageKey) ?? emptyLots,
    () => emptyLots,
  );
  return JSON.parse(snapshot);
}

export async function postApi<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Serviço indisponível.");
  return data;
}

export function registerDonation(input: DonationInput) {
  return postApi<{
    accepted: boolean;
    reason: string;
    expiresAt: string;
    persistedId?: string;
    risk: string;
    transport: string;
    minutes: number;
  }>("/api/triage", input);
}

export function toLot(input: DonationInput, result: Awaited<ReturnType<typeof registerDonation>>): Lot {
  return {
    ...input,
    id: result.persistedId ?? crypto.randomUUID(),
    createdAt: Date.now(),
    expiresAt: result.expiresAt,
    persistedId: result.persistedId,
  };
}

export function isExpired(lot: Lot, now: number) {
  return !lot.delivered && Date.parse(lot.expiresAt) < now;
}

export function calculateAllocations(lots: Lot[], except: string, now: number) {
  const totals: Record<string, number> = {};
  for (const lot of lots) {
    if (lot.id === except || !lot.route || isExpired(lot, now)) continue;
    const point = lot.route.destination;
    totals[point] = (totals[point] ?? 0) + lot.portions;
  }
  return totals;
}

export function lotLabel(lot: Lot) {
  return `Lote ${(lot.persistedId ?? lot.id).slice(0, 8).toUpperCase()}`;
}

export function lotOrigin(lot: Lot) {
  return donors[lot.donorIndex ?? 0]?.name ?? "Doador fictício";
}

export function minutesLeft(deadline: string, reference: number) {
  return Math.ceil((Date.parse(deadline) - reference) / 60_000);
}

export function useClock() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const update = () => setNow(Date.now());
    const initial = window.setTimeout(update, 0);
    const timer = window.setInterval(update, 15_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, []);
  return now;
}
