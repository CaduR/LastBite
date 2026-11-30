import { expect, it } from "vitest";
import { type Lot } from "@/components/workspace-state";
import { carriers, changeAssignment, routeKey, transportStatus } from "./transport";
import { occurrenceFor, type WeeklyTemplate } from "./weekly-rescue";

const now = Date.parse("2026-11-30T15:00:00Z");
const route: NonNullable<Lot["route"]> = {
  destination: "Ponto fictício", dropoffAt: new Date(now + 600_000).toISOString(),
  duration: 300, distance: 500, estimated: true,
  geometry: { type: "LineString", coordinates: [[0, 0], [1, 1]] },
  stops: [{ action: "pickup", name: "Origem A", lotId: "a" }, { action: "pickup", name: "Origem B", lotId: "b" }],
};

const first: Lot = {
  id: "a", example: "accepted", portions: 20, delivery_mode: "municipal_pickup",
  expiresAt: new Date(now + 3_600_000).toISOString(), route,
};
const second = { ...first, id: "b" };
const group = [first, second];

it("reassigns a consolidated route before pickup and records each lot in order", () => {
  expect(routeKey(first)).toBe(routeKey(second));
  const assigned = changeAssignment(group, { picked: [] }, { type: "claim", carrier: carriers[0] }, now);
  expect(() => changeAssignment(group, assigned, { type: "claim", carrier: carriers[1] }, now)).toThrow();
  const released = changeAssignment(group, assigned, { type: "release", carrier: carriers[0] }, now);
  expect(transportStatus(first, now, released)).toBe("Precisa de substituição");
  const reassigned = changeAssignment(group, released, { type: "claim", carrier: carriers[1] }, now);
  expect(() => changeAssignment(group, reassigned, { type: "pickup", carrier: carriers[1], lotId: "b" }, now)).toThrow();
  const picked = changeAssignment(group, reassigned, { type: "pickup", carrier: carriers[1], lotId: "a" }, now);
  expect(transportStatus(first, now, picked)).toBe("Em trânsito");
  expect(transportStatus(second, now, picked)).toBe("Assumida");
  expect(() => changeAssignment(group, picked, { type: "release", carrier: carriers[1] }, now)).toThrow();
});

it("blocks a claim if the revised arrival misses any lot's window", () => {
  const short = { ...second, expiresAt: new Date(now + 600_000).toISOString() };
  const claim = { type: "claim", carrier: carriers[0] } as const;
  expect(() => changeAssignment([first, short], { picked: [] }, claim, now + 1000)).toThrow(/janela/);
  expect(transportStatus({ ...first, delivery_mode: "self_delivery" }, now)).toBe("A caminho");
});

it("uses the weekday in São Paulo for a weekly occurrence around midnight UTC", () => {
  const template: WeeklyTemplate = { weekday: 1, time: "16:00", donorIndex: 1, preferredDestination: 0, portions: 30, example: "bakery" };
  expect(occurrenceFor(template, Date.parse("2026-12-01T01:00:00Z"))).toBe("2026-11-30");
  expect(occurrenceFor(template, Date.parse("2026-12-01T03:00:00Z"))).toBeUndefined();
});
