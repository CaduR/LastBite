ALTER TABLE "organizations" ADD COLUMN "stock" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" ADD CONSTRAINT "nonnegative_stock" CHECK ("organizations"."stock" >= 0);