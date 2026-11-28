import "server-only";
import { and, eq } from "drizzle-orm";
import { donor, type DonationInput } from "@/lib/demo";
import type { RouteEstimate } from "@/lib/osrm";
import { getDb } from "./index";
import { donations, organizations, routes, routeStops } from "./schema";

const donorId = "20000000-0000-4000-8000-000000000001";

export async function storeDonation(input: DonationInput, description: string, accepted: boolean, expiresAt: Date) {
  if (!process.env.DATABASE_URL) return;
  const db = getDb();
  return db.transaction(async (tx) => {
    await tx.insert(organizations).values({
      id: donorId, name: donor.name, type: "donor", longitude: donor.coordinates[0],
      latitude: donor.coordinates[1], capacityOrDemand: 120,
    }).onConflictDoNothing();
    const [row] = await tx.insert(donations).values({
      donorId, description, portions: input.portions, deliveryMode: input.delivery_mode,
      status: accepted ? "pending" : "rejected", preparedAt: new Date(), expiresAt,
    }).returning({ id: donations.id });
    return row.id;
  });
}

export async function getStoredDonation(id: string) {
  if (!process.env.DATABASE_URL) return;
  const [row] = await getDb().select().from(donations).where(eq(donations.id, id)).limit(1);
  return row;
}

export async function storeRoute(id: string, route: RouteEstimate, destination: { name: string; demand: number; coordinates: [number, number] }, dropoffAt: Date, pickup: boolean) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const [updated] = await tx.update(donations).set({ status: "routed" })
      .where(and(eq(donations.id, id), eq(donations.status, "pending"))).returning({ id: donations.id });
    if (!updated) return;
    const [point] = await tx.insert(organizations).values({
      type: "distribution_point", name: destination.name, capacityOrDemand: destination.demand,
      longitude: destination.coordinates[0], latitude: destination.coordinates[1],
    }).returning({ id: organizations.id });
    const [record] = await tx.insert(routes).values({
      distanceMeters: route.distance, durationSeconds: route.duration, estimated: route.estimated, geometry: route.geometry,
    }).returning({ id: routes.id });
    if (pickup) await tx.insert(routeStops).values({
      routeId: record.id, donationId: id, organizationId: donorId, position: 1, action: "pickup", expectedAt: new Date(),
    });
    await tx.insert(routeStops).values({
      routeId: record.id, donationId: id, organizationId: point.id, position: pickup ? 2 : 1, action: "dropoff", expectedAt: dropoffAt,
    });
    return record.id;
  });
}

export async function confirmStoredDonation(id: string) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const [record] = await tx.select().from(donations).where(eq(donations.id, id)).limit(1);
    if (!record || record.expiresAt.getTime() < Date.now()) return false;
    if (record.status === "delivered") return true;
    const [updated] = await tx.update(donations).set({ status: "delivered" })
      .where(and(eq(donations.id, id), eq(donations.status, "routed"))).returning({ id: donations.id });
    if (!updated) return false;
    await tx.update(routeStops).set({ completedAt: new Date() })
      .where(and(eq(routeStops.donationId, id), eq(routeStops.action, "dropoff")));
    return true;
  });
}
