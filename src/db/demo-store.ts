import "server-only";
import { createHash } from "node:crypto";
import { and, desc, eq, inArray, sql, sum } from "drizzle-orm";
import { destinations, donors, examples as examplesByName, type DonationInput } from "@/lib/demo";
import type { RouteEstimate } from "@/lib/osrm";
import { getDb } from "./index";
import { donations, organizations, routes, routeStops } from "./schema";

function donorId(index: number) {
  return `20000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`;
}

function destinationId(name: string, scenario: string) {
  const hash = createHash("sha256").update(`${scenario}:${destinations.findIndex((point) => point.name === name)}`).digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-${hash.slice(12, 16)}-${hash.slice(16, 20)}-${hash.slice(20, 32)}`;
}

export async function storeDonation(input: DonationInput, label: string, accepted: boolean, expiresAt: Date, preparedAt: Date) {
  if (!process.env.DATABASE_URL) return;
  const db = getDb();
  const index = input.donorIndex ?? 0;
  const donor = donors[index];
  return db.transaction(async (tx) => {
    await tx.insert(organizations).values({
      id: donorId(index), name: donor.name, type: "donor", longitude: donor.coordinates[0],
      latitude: donor.coordinates[1], capacityOrDemand: 120,
    }).onConflictDoNothing();
    const [row] = await tx.insert(donations).values({
      donorId: donorId(index), scenarioId: input.scenarioId, description: input.description ? `${label}: ${input.description}` : label,
      portions: input.portions, deliveryMode: input.delivery_mode,
      status: accepted ? "pending" : "rejected", preparedAt, expiresAt,
    }).returning({ id: donations.id });
    return row.id;
  });
}

export async function getStoredDonation(id: string) {
  if (!process.env.DATABASE_URL) return;
  const [row] = await getDb().select().from(donations).where(eq(donations.id, id)).limit(1);
  return row;
}

export async function listStoredScenario(scenario: string) {
  const db = getDb();
  const rows = await db.select().from(donations)
    .leftJoin(routeStops, and(eq(routeStops.donationId, donations.id), eq(routeStops.action, "dropoff")))
    .leftJoin(routes, eq(routes.id, routeStops.routeId))
    .leftJoin(organizations, eq(organizations.id, routeStops.organizationId))
    .where(eq(donations.scenarioId, scenario)).orderBy(desc(donations.createdAt)).limit(120);
  const routeIds = [...new Set(rows.flatMap((row) => row.routes ? [row.routes.id] : []))];
  const stops = routeIds.length ? await db.select({
    routeId: routeStops.routeId, action: routeStops.action, name: organizations.name, lotId: routeStops.donationId,
  }).from(routeStops).innerJoin(organizations, eq(organizations.id, routeStops.organizationId))
    .where(inArray(routeStops.routeId, routeIds)).orderBy(routeStops.position) : [];
  return rows.filter((row) => row.donations.status !== "rejected").map((row) => {
    const lot = row.donations;
    const example = (Object.keys(examplesByName) as (keyof typeof examplesByName)[]).find(
      (key) => lot.description.split(":")[0] === examplesByName[key].label,
    ) ?? "accepted";
    return {
      id: lot.id, persistedId: lot.id, scenarioId: scenario, example,
      donorIndex: Number(lot.donorId.slice(-2)) - 1,
      portions: lot.portions, delivery_mode: lot.deliveryMode, createdAt: lot.createdAt.getTime(),
      expiresAt: lot.expiresAt.toISOString(), delivered: lot.status === "delivered",
      deliveredAt: row.route_stops?.completedAt?.getTime(),
      route: row.routes && row.route_stops && row.organizations ? {
        destination: row.organizations.name, dropoffAt: row.route_stops.expectedAt.toISOString(),
        duration: row.routes.durationSeconds, distance: row.routes.distanceMeters,
        geometry: row.routes.geometry, estimated: row.routes.estimated,
        stops: stops.filter((stop) => stop.routeId === row.routes?.id),
      } : undefined,
    };
  });
}

export async function storeRoute(ids: string[], scenario: string, route: RouteEstimate, destination: { name: string; demand: number; coordinates: [number, number] }, dropoffAt: Date, pickup: boolean) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const pointId = destinationId(destination.name, scenario);
    await tx.insert(organizations).values({
      id: pointId, type: "distribution_point", name: destination.name, capacityOrDemand: destination.demand,
      longitude: destination.coordinates[0], latitude: destination.coordinates[1],
    }).onConflictDoNothing();
    const [point] = await tx.select().from(organizations).where(eq(organizations.id, pointId)).for("update");
    const locked = await tx.select().from(donations).where(inArray(donations.id, ids)).orderBy(donations.id).for("update");
    if (locked.length !== ids.length || locked.some((lot) => lot.status !== "pending" || lot.expiresAt < dropoffAt)) return;
    const [reserved] = await tx.select({ portions: sum(donations.portions) }).from(routeStops)
      .innerJoin(donations, eq(routeStops.donationId, donations.id))
      .where(and(eq(routeStops.organizationId, pointId), eq(routeStops.action, "dropoff"), eq(donations.status, "routed"), sql`${donations.expiresAt} >= now()`));
    const portions = locked.reduce((total, lot) => total + lot.portions, 0);
    if (point.stock + Number(reserved.portions ?? 0) + portions > point.capacityOrDemand) return;
    await tx.update(donations).set({ status: "routed" }).where(inArray(donations.id, ids));
    const [record] = await tx.insert(routes).values({
      distanceMeters: route.distance, durationSeconds: route.duration, estimated: route.estimated, geometry: route.geometry,
    }).returning({ id: routes.id });
    const pickupStops = pickup ? ids.map((id, index) => ({
      routeId: record.id, donationId: id, organizationId: locked.find((lot) => lot.id === id)!.donorId,
      position: index + 1, action: "pickup" as const, expectedAt: new Date(),
    })) : [];
    await tx.insert(routeStops).values([...pickupStops, ...ids.map((id, index) => ({
      routeId: record.id, donationId: id, organizationId: point.id,
      position: pickupStops.length + index + 1, action: "dropoff" as const, expectedAt: dropoffAt,
    }))]);
    return record.id;
  });
}

export async function confirmStoredDonation(id: string) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const [stop] = await tx.select().from(routeStops).where(and(eq(routeStops.donationId, id), eq(routeStops.action, "dropoff"))).limit(1);
    if (!stop) return false;
    await tx.select({ id: organizations.id }).from(organizations).where(eq(organizations.id, stop.organizationId)).for("update");
    const [record] = await tx.select().from(donations).where(eq(donations.id, id)).for("update");
    if (!record) return false;
    if (record.status === "delivered") return true;
    if (record.expiresAt.getTime() < Date.now()) return false;
    const [updated] = await tx.update(donations).set({ status: "delivered" })
      .where(and(eq(donations.id, id), eq(donations.status, "routed"))).returning({ id: donations.id });
    if (!updated) return false;
    await tx.update(routeStops).set({ completedAt: new Date() }).where(eq(routeStops.id, stop.id));
    await tx.update(organizations).set({ stock: sql`${organizations.stock} + ${record.portions}` })
      .where(eq(organizations.id, stop.organizationId));
    return true;
  });
}
