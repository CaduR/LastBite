import { sql } from "drizzle-orm";
import { boolean, check, index, integer, jsonb, pgEnum, pgTable, real, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

export const organizationType = pgEnum("organization_type", ["donor", "distribution_point"]);
export const deliveryMode = pgEnum("delivery_mode", ["municipal_pickup", "self_delivery"]);
export const donationStatus = pgEnum("donation_status", ["pending", "rejected", "routed", "delivered"]);
export const stopAction = pgEnum("stop_action", ["pickup", "dropoff"]);

export const organizations = pgTable("organizations", {
  id: uuid().defaultRandom().primaryKey(),
  name: text().notNull(),
  type: organizationType().notNull(),
  longitude: real().notNull(),
  latitude: real().notNull(),
  capacityOrDemand: integer("capacity_or_demand").notNull(),
  stock: integer().notNull().default(0),
}, (table) => [
  check("positive_capacity", sql`${table.capacityOrDemand} >= 0`),
  check("nonnegative_stock", sql`${table.stock} >= 0`),
]);

export const donations = pgTable("donations", {
  id: uuid().defaultRandom().primaryKey(),
  donorId: uuid("donor_id").notNull().references(() => organizations.id),
  scenarioId: uuid("scenario_id"),
  description: text().notNull(),
  portions: integer().notNull(),
  deliveryMode: deliveryMode("delivery_mode").notNull(),
  status: donationStatus().notNull().default("pending"),
  preparedAt: timestamp("prepared_at", { withTimezone: true }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  check("positive_portions", sql`${table.portions} > 0`),
  index("donations_status_expiry_idx").on(table.status, table.expiresAt),
  index("donations_scenario_created_idx").on(table.scenarioId, table.createdAt),
]);

export const routes = pgTable("routes", {
  id: uuid().defaultRandom().primaryKey(),
  distanceMeters: real("distance_meters").notNull(),
  durationSeconds: real("duration_seconds").notNull(),
  estimated: boolean().notNull(),
  geometry: jsonb().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const routeStops = pgTable("route_stops", {
  id: uuid().defaultRandom().primaryKey(),
  routeId: uuid("route_id").notNull().references(() => routes.id),
  donationId: uuid("donation_id").notNull().references(() => donations.id),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id),
  position: integer().notNull(),
  action: stopAction().notNull(),
  expectedAt: timestamp("expected_at", { withTimezone: true }).notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, (table) => [
  unique().on(table.routeId, table.position),
  unique().on(table.routeId, table.donationId, table.action),
  index("route_stops_donation_action_idx").on(table.donationId, table.action),
  index("route_stops_organization_action_idx").on(table.organizationId, table.action),
]);
export { pilotParticipants, pilotOffers, pilotEvents, pilotRole, pilotState, pilotMode } from "./pilot";
