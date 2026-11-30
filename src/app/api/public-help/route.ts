import { helpAreaCoordinates, parseHelpPoints } from "@/lib/public-help";

const categories = ["CRAS", "Cozinha Comunitária", "Banco de Alimentos", "ONG"];

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const latitude = params.get("lat");
  const longitude = params.get("lon");
  const parsed = helpAreaCoordinates.safeParse({
    lat: latitude?.trim() ? Number(latitude) : undefined,
    lon: longitude?.trim() ? Number(longitude) : undefined,
  });
  if (!parsed.success) return Response.json({ error: "Selecione uma cidade brasileira." }, { status: 400 });
  const lat = Number(parsed.data.lat.toFixed(2));
  const lon = Number(parsed.data.lon.toFixed(2));
  const bounds = { south: lat - .14, west: lon - .16, north: lat + .14, east: lon + .16 };
  const bbox = [bounds.west, bounds.south, bounds.east, bounds.north].map((value) => value.toFixed(2)).join(",");
  const results = await Promise.allSettled(categories.map(async (category) => {
    const url = new URL("https://photon.komoot.io/api/");
    url.search = new URLSearchParams({ q: category, bbox, countrycode: "BR", limit: "12" }).toString();
    const response = await fetch(url, { signal: AbortSignal.timeout(6500), next: { revalidate: 300 } });
    if (!response.ok) throw new Error("Fonte de locais públicos indisponível.");
    return parseHelpPoints(await response.json(), bounds);
  }));
  if (results.every((result) => result.status === "rejected")) {
    return Response.json({ error: "A consulta aos locais públicos está indisponível." }, { status: 503 });
  }
  const places = results.flatMap((result) => result.status === "fulfilled" ? result.value : []);
  return Response.json({
    places: [...new Map(places.map((place) => [place.id, place])).values()],
    partial: results.some((result) => result.status === "rejected"),
  }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60" } });
}
