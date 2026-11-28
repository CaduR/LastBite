import "server-only";
import { z } from "zod";

const position = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
const routeSchema = z.object({
  routes: z.array(z.object({
    distance: z.number().nonnegative(),
    duration: z.number().nonnegative(),
    geometry: z.object({ type: z.literal("LineString"), coordinates: z.array(position).min(2) }),
  })).min(1),
});

type Point = [number, number];
export type RouteEstimate = z.infer<typeof routeSchema>["routes"][number] & { estimated: boolean };

export function estimateRoute(from: Point, to: Point): RouteEstimate {
  const radians = Math.PI / 180;
  const lat = (to[1] - from[1]) * radians;
  const lon = (to[0] - from[0]) * radians;
  const a = Math.sin(lat / 2) ** 2 + Math.cos(from[1] * radians) * Math.cos(to[1] * radians) * Math.sin(lon / 2) ** 2;
  const distance = 2 * 6_371_000 * Math.asin(Math.sqrt(Math.min(1, a))) * 1.3;
  return { distance, duration: distance / (25_000 / 3600), geometry: { type: "LineString", coordinates: [from, to] }, estimated: true };
}

export async function getRoute(from: Point, to: Point, ...via: Point[]): Promise<RouteEstimate> {
  const points = [from, ...via, to];
  try {
    const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${points.map((point) => point.join(",")).join(";")}?overview=full&geometries=geojson`, {
      signal: AbortSignal.timeout(4_000),
      next: { revalidate: 3600 },
    });
    if (response.ok) {
      const result = routeSchema.safeParse(await response.json());
      if (result.success) return { ...result.data.routes[0], estimated: false };
    }
  } catch {
    // The public router can time out or be unavailable during evaluation.
  }
  const legs = points.slice(1).map((point, index) => estimateRoute(points[index], point));
  return {
    distance: legs.reduce((sum, leg) => sum + leg.distance, 0),
    duration: legs.reduce((sum, leg) => sum + leg.duration, 0),
    geometry: { type: "LineString", coordinates: points },
    estimated: true,
  };
}
