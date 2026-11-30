import type { Lot } from "@/components/workspace-state";

export const carriers = ["Equipe Aurora", "Equipe Horizonte"] as const;
export type Carrier = (typeof carriers)[number];
export type Assignment = { carrier?: Carrier; picked: string[]; replacement?: boolean; arrival?: number };
export type TransportAction = { type: "claim" | "release" | "pickup"; carrier: Carrier; lotId?: string };

export function transportLotId(lot: Lot) {
  return lot.persistedId ?? lot.id;
}

export function routeKey(lot: Lot) {
  const pickups = lot.route?.stops.flatMap((stop) => stop.action === "pickup" && stop.lotId ? [stop.lotId] : []);
  return pickups?.length ? [...new Set(pickups)].sort().join("/") : transportLotId(lot);
}

export function expiry(lot: Lot) {
  return Date.parse(lot.expiresAt);
}

export function delayedArrival(lot: Lot, now: number, assignment?: Assignment) {
  if (!lot.route) return 0;
  const original = Date.parse(lot.route.dropoffAt);
  if (lot.delivery_mode === "self_delivery") return original;
  if (assignment?.picked.includes(transportLotId(lot))) return assignment.arrival ?? original;
  return Math.max(original, now + (lot.route.duration + 300) * 1000);
}

export function transportStatus(lot: Lot, now: number, assignment?: Assignment) {
  if (lot.delivered) return "Recebido";
  if (expiry(lot) < now) return "Expirado";
  if (!lot.route) return "Aguardando rota";
  if (lot.delivery_mode === "self_delivery") return "A caminho";
  if (assignment?.picked.includes(transportLotId(lot))) return "Em trânsito";
  if (assignment?.carrier) return "Assumida";
  return assignment?.replacement ? "Precisa de substituição" : "Sem responsável";
}

export function changeAssignment(lots: Lot[], current: Assignment, action: TransportAction, now: number): Assignment {
  if (action.type === "release") {
    if (current.carrier !== action.carrier || current.picked.length || lots.some((lot) => lot.delivered)) {
      throw new Error("A substituição só está disponível antes da primeira coleta.");
    }
    return { picked: [], replacement: true };
  }

  if (action.type === "claim") {
    if (current.carrier) throw new Error("Esta rota já tem uma equipe responsável.");
    if (!lots.length || lots.some((lot) => delayedArrival(lot, now) > expiry(lot))) {
      throw new Error("A previsão ultrapassa a janela de um lote. Consulte a Central.");
    }
    return { carrier: action.carrier, picked: [] };
  }

  if (current.carrier !== action.carrier) throw new Error("Assuma a rota antes de registrar uma coleta.");
  const next = lots.find((lot) => !lot.delivered && !current.picked.includes(transportLotId(lot)) && expiry(lot) >= now);
  if (!next || next.id !== action.lotId) throw new Error("Registre a próxima coleta da rota.");
  const arrival = delayedArrival(next, now);
  if (arrival > expiry(next)) throw new Error("A previsão ultrapassa a janela deste lote.");
  return { ...current, arrival, picked: [...current.picked, transportLotId(next)] };
}
