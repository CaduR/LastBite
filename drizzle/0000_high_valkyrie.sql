CREATE TYPE "public"."delivery_mode" AS ENUM('municipal_pickup', 'self_delivery');--> statement-breakpoint
CREATE TYPE "public"."donation_status" AS ENUM('pending', 'rejected', 'routed', 'delivered');--> statement-breakpoint
CREATE TYPE "public"."organization_type" AS ENUM('donor', 'distribution_point');--> statement-breakpoint
CREATE TYPE "public"."stop_action" AS ENUM('pickup', 'dropoff');--> statement-breakpoint
CREATE TABLE "donations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"donor_id" uuid NOT NULL,
	"description" text NOT NULL,
	"portions" integer NOT NULL,
	"delivery_mode" "delivery_mode" NOT NULL,
	"status" "donation_status" DEFAULT 'pending' NOT NULL,
	"prepared_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "positive_portions" CHECK ("donations"."portions" > 0)
);
--> statement-breakpoint
CREATE TABLE "organizations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"type" "organization_type" NOT NULL,
	"longitude" real NOT NULL,
	"latitude" real NOT NULL,
	"capacity_or_demand" integer NOT NULL,
	CONSTRAINT "positive_capacity" CHECK ("organizations"."capacity_or_demand" >= 0)
);
--> statement-breakpoint
CREATE TABLE "route_stops" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"route_id" uuid NOT NULL,
	"donation_id" uuid NOT NULL,
	"organization_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"action" "stop_action" NOT NULL,
	"expected_at" timestamp with time zone NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "route_stops_route_id_position_unique" UNIQUE("route_id","position"),
	CONSTRAINT "route_stops_route_id_donation_id_action_unique" UNIQUE("route_id","donation_id","action")
);
--> statement-breakpoint
CREATE TABLE "routes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"distance_meters" real NOT NULL,
	"duration_seconds" real NOT NULL,
	"estimated" boolean NOT NULL,
	"geometry" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "donations" ADD CONSTRAINT "donations_donor_id_organizations_id_fk" FOREIGN KEY ("donor_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "route_stops" ADD CONSTRAINT "route_stops_route_id_routes_id_fk" FOREIGN KEY ("route_id") REFERENCES "public"."routes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "route_stops" ADD CONSTRAINT "route_stops_donation_id_donations_id_fk" FOREIGN KEY ("donation_id") REFERENCES "public"."donations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "route_stops" ADD CONSTRAINT "route_stops_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "donations_status_expiry_idx" ON "donations" USING btree ("status","expires_at");