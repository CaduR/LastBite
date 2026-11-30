import { boolean, check, index, integer, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { pilotRoles, pilotStates } from "@/lib/pilot";

export const pilotRole = pgEnum("pilot_role", pilotRoles);
export const pilotState = pgEnum("pilot_state", pilotStates);
export const pilotMode = pgEnum("pilot_mode", ["municipal_pickup", "self_delivery"]);

export const pilotParticipants = pgTable("pilot_participants", {
  id: uuid().defaultRandom().primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  role: pilotRole().notNull(),
  name: text().notNull(),
  address: text().notNull(),
  active: boolean().notNull().default(true),
}).enableRLS();

export const pilotOffers = pgTable("pilot_offers", {
  id: uuid().defaultRandom().primaryKey(),
  restaurantId: uuid("restaurant_id").notNull().references(() => pilotParticipants.id),
  receiverId: uuid("receiver_id").notNull().references(() => pilotParticipants.id),
  carrierId: uuid("carrier_id").references(() => pilotParticipants.id),
  food: text().notNull(),
  portions: integer().notNull(),
  mode: pilotMode().notNull(),
  state: pilotState().notNull().default("offered"),
  availableAt: timestamp("available_at", { withTimezone: true }).notNull(),
  until: timestamp("until_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check("pilot_offer_portions", sql`${table.portions} BETWEEN 1 AND 1000`),
  check("pilot_offer_window", sql`${table.until} > ${table.availableAt}`),
  index("pilot_offer_restaurant_idx").on(table.restaurantId, table.createdAt),
  index("pilot_offer_receiver_idx").on(table.receiverId, table.createdAt),
  index("pilot_offer_carrier_idx").on(table.carrierId, table.createdAt),
  index("pilot_offer_state_idx").on(table.state, table.mode),
]).enableRLS();

export const pilotEvents = pgTable("pilot_events", {
  id: uuid().defaultRandom().primaryKey(),
  offerId: uuid("offer_id").notNull().references(() => pilotOffers.id),
  actorName: text("actor_name").notNull(),
  state: pilotState().notNull(),
  at: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("pilot_event_offer_idx").on(table.offerId, table.at)]).enableRLS();
