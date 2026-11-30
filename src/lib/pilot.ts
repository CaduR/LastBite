import { z } from "zod";

export const pilotRoles = ["restaurant", "receiver", "carrier", "operator"] as const;
export type PilotRole = (typeof pilotRoles)[number];
export const roleNames: Record<PilotRole, string> = {
  restaurant: "Restaurante", receiver: "Receptor", carrier: "Transporte", operator: "Central",
};
export const pilotStates = ["offered", "accepted", "declined", "assigned", "collected", "received", "cancelled"] as const;
export type PilotState = (typeof pilotStates)[number];
export const stateNames: Record<PilotState, string> = {
  offered: "Aguardando aceite", accepted: "Aceita", declined: "Recusada", assigned: "Coleta assumida",
  collected: "Em transporte", received: "Recebida", cancelled: "Cancelada",
};

export const participantInput = z.object({
  role: z.enum(pilotRoles).exclude(["operator"]),
  name: z.string().trim().min(2).max(100),
  address: z.string().trim().min(5).max(200),
});
export const offerInput = z.object({
  receiverId: z.uuid(),
  food: z.string().trim().min(2).max(180),
  portions: z.number().int().min(1).max(1000),
  mode: z.enum(["municipal_pickup", "self_delivery"]),
  availableAt: z.iso.datetime(),
  until: z.iso.datetime(),
}).refine((data) => Date.parse(data.until) > Date.parse(data.availableAt));
export const actions = ["accept", "decline", "claim", "release", "collect", "receive", "cancel"] as const;
export type PilotAction = (typeof actions)[number];
export const actionNames: Record<PilotAction, string> = {
  accept: "Aceitar oferta", decline: "Recusar oferta", claim: "Assumir coleta", release: "Liberar coleta", collect: "Registrar retirada",
  receive: "Confirmar recebimento", cancel: "Cancelar oferta",
};
export type PilotActor = { id: string; name: string; role: PilotRole; address: string };
export type PilotOffer = {
  id: string; restaurantId: string; receiverId: string; carrierId: string | null;
  food: string; portions: number; mode: "municipal_pickup" | "self_delivery";
  availableAt: string; until: string; state: PilotState;
};
export type PilotEvent = { offerId: string; actorName: string; state: PilotState; at: string };

export function allowedPilotActions(offer: PilotOffer, actor: PilotActor, now: number): PilotAction[] {
  if (["cancelled", "received", "declined"].includes(offer.state)) return [];
  const result: PilotAction[] = [];
  if ((actor.id === offer.restaurantId || actor.role === "operator") && !["collected"].includes(offer.state)) result.push("cancel");
  if (now > Date.parse(offer.until)) return result;
  if (actor.id === offer.receiverId && offer.state === "offered") result.push("accept", "decline");
  if (offer.mode === "municipal_pickup" && actor.role === "carrier") {
    if (offer.state === "accepted") result.push("claim");
    if (offer.state === "assigned" && offer.carrierId === actor.id) {
      result.push("release");
      if (now >= Date.parse(offer.availableAt)) result.push("collect");
    }
  }
  const ready = offer.mode === "self_delivery" ? offer.state === "accepted" : offer.state === "collected";
  if (actor.id === offer.receiverId && ready && now >= Date.parse(offer.availableAt)) result.push("receive");
  return result;
}

export const nextPilotState: Record<PilotAction, PilotState> = {
  accept: "accepted", decline: "declined", claim: "assigned", release: "accepted", collect: "collected", receive: "received", cancel: "cancelled",
};
