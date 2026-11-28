CREATE INDEX "donations_scenario_created_idx" ON "donations" USING btree ("scenario_id","created_at");--> statement-breakpoint
CREATE INDEX "route_stops_donation_action_idx" ON "route_stops" USING btree ("donation_id","action");--> statement-breakpoint
CREATE INDEX "route_stops_organization_action_idx" ON "route_stops" USING btree ("organization_id","action");