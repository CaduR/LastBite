CREATE TYPE "public"."pilot_mode" AS ENUM('municipal_pickup', 'self_delivery');--> statement-breakpoint
CREATE TYPE "public"."pilot_role" AS ENUM('restaurant', 'receiver', 'carrier', 'operator');--> statement-breakpoint
CREATE TYPE "public"."pilot_state" AS ENUM('offered', 'accepted', 'declined', 'assigned', 'collected', 'received', 'cancelled');--> statement-breakpoint
CREATE TABLE "pilot_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"offer_id" uuid NOT NULL,
	"actor_name" text NOT NULL,
	"state" "pilot_state" NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "pilot_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "pilot_offers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"receiver_id" uuid NOT NULL,
	"carrier_id" uuid,
	"food" text NOT NULL,
	"portions" integer NOT NULL,
	"mode" "pilot_mode" NOT NULL,
	"state" "pilot_state" DEFAULT 'offered' NOT NULL,
	"available_at" timestamp with time zone NOT NULL,
	"until_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pilot_offer_portions" CHECK ("pilot_offers"."portions" BETWEEN 1 AND 1000),
	CONSTRAINT "pilot_offer_window" CHECK ("pilot_offers"."until_at" > "pilot_offers"."available_at")
);
--> statement-breakpoint
ALTER TABLE "pilot_offers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "pilot_participants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"token_hash" text NOT NULL,
	"role" "pilot_role" NOT NULL,
	"name" text NOT NULL,
	"address" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "pilot_participants_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "pilot_participants" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "pilot_events" ADD CONSTRAINT "pilot_events_offer_id_pilot_offers_id_fk" FOREIGN KEY ("offer_id") REFERENCES "public"."pilot_offers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pilot_offers" ADD CONSTRAINT "pilot_offers_restaurant_id_pilot_participants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."pilot_participants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pilot_offers" ADD CONSTRAINT "pilot_offers_receiver_id_pilot_participants_id_fk" FOREIGN KEY ("receiver_id") REFERENCES "public"."pilot_participants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pilot_offers" ADD CONSTRAINT "pilot_offers_carrier_id_pilot_participants_id_fk" FOREIGN KEY ("carrier_id") REFERENCES "public"."pilot_participants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pilot_event_offer_idx" ON "pilot_events" USING btree ("offer_id","at");--> statement-breakpoint
CREATE INDEX "pilot_offer_restaurant_idx" ON "pilot_offers" USING btree ("restaurant_id","created_at");--> statement-breakpoint
CREATE INDEX "pilot_offer_receiver_idx" ON "pilot_offers" USING btree ("receiver_id","created_at");--> statement-breakpoint
CREATE INDEX "pilot_offer_carrier_idx" ON "pilot_offers" USING btree ("carrier_id","created_at");--> statement-breakpoint
CREATE INDEX "pilot_offer_state_idx" ON "pilot_offers" USING btree ("state","mode");