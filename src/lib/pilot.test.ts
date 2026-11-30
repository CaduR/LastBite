import { expect, it } from "vitest";
import { allowedPilotActions, type PilotActor, type PilotOffer } from "./pilot";
import { bauru, localHelpPoints, parseHelpPoints } from "./public-help";

const now = Date.parse("2026-11-30T20:00:00Z");
const actor = (id: string, role: PilotActor["role"]): PilotActor => ({ id, role, name: id, address: "Bauru" });
const offer: PilotOffer = {
  id: "offer", restaurantId: "restaurant", receiverId: "receiver", carrierId: null,
  food: "Lote de teste", portions: 12, mode: "municipal_pickup", state: "offered",
  availableAt: new Date(now).toISOString(), until: new Date(now + 60_000).toISOString(),
};

it("restricts each handoff to its organization and blocks expired actions", () => {
  const receiver = actor("receiver", "receiver");
  const carrier = actor("driver", "carrier");
  expect(allowedPilotActions(offer, actor("other", "receiver"), now)).toEqual([]);
  expect(allowedPilotActions(offer, receiver, now)).toEqual(["accept", "decline"]);
  const accepted = { ...offer, state: "accepted" } as const;
  expect(allowedPilotActions(accepted, carrier, now)).toEqual(["claim"]);
  expect(allowedPilotActions(accepted, receiver, now)).toEqual([]);
  const assigned = { ...offer, state: "assigned", carrierId: carrier.id } as const;
  expect(allowedPilotActions(assigned, carrier, now)).toEqual(["release", "collect"]);
  expect(allowedPilotActions(assigned, actor("another-driver", "carrier"), now)).toEqual([]);
  expect(allowedPilotActions({ ...assigned, state: "collected" }, receiver, now)).toEqual(["receive"]);
  expect(allowedPilotActions({ ...assigned, state: "collected" }, receiver, now + 61_000)).toEqual([]);
  expect(allowedPilotActions({ ...accepted, mode: "self_delivery" }, receiver, now)).toEqual(["receive"]);
});

it("maps public facilities and ignores irrelevant and out-of-area results", () => {
  const point = (id: number, name: string, lon = -49.1) => ({
    geometry: { coordinates: [lon, -22.3] },
    properties: { name, osm_type: "N", osm_id: id, countrycode: "BR" },
  });
  const bounds = { south: -23, north: -22, west: -50, east: -49 };
  const result = parseHelpPoints({ features: [
    point(1, "Banco de Alimentos Municipal"),
    point(2, "Banco de Leite Humano"),
    point(3, "CRAS fora da área", -48.9),
    point(4, "CRAS Centro"),
  ] }, bounds);
  expect(result.map((place) => place.name)).toEqual(["Banco de Alimentos Municipal", "CRAS Centro"]);
  expect(result[0].source).toBe("https://www.openstreetmap.org/node/1");
  expect(localHelpPoints(bauru)[0]?.name).toBe("Sesc Mesa Brasil Bauru");
  expect(localHelpPoints({ ...bauru, name: "Área visível" }).filter((place) => place.category === "Organização social")).toHaveLength(4);
  expect(localHelpPoints({ name: "Recife", lat: -8.05, lon: -34.9 })).toHaveLength(0);
});
