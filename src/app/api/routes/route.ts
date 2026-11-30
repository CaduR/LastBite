import { z } from "zod";
import { canDeliver, destinations, donationInput, donors, examples } from "@/lib/demo";
import { estimateRoute, getRoute } from "@/lib/osrm";
import { getStoredDonation, listStoredScenario, storeRoute } from "@/db/demo-store";

const lotInput = donationInput.extend({ expiresAt: z.iso.datetime(), id: z.uuid().optional(), persistedId: z.uuid().optional() });
const requestSchema = lotInput.extend({
  companions: z.array(lotInput).max(2).optional(),
  allocated: z.record(z.string().max(80), z.number().int().nonnegative()).optional(),
});
const error = (message: string, status = 409) => Response.json({ error: message }, { status });

export async function GET(request: Request) {
  const scenario = z.uuid().safeParse(new URL(request.url).searchParams.get("scenario"));
  if (!process.env.DATABASE_URL || !scenario.success) return error("Cenário indisponível.", 400);
  return Response.json(await listStoredScenario(scenario.data), {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return error("Selecione uma doação aceita na simulação.", 400);
  const input = parsed.data;
  const lots = [input, ...(input.companions ?? [])];
  if (lots.some((lot) => !examples[lot.example].accepted)) return error("A fila contém um lote recusado.", 400);
  const records = await Promise.all(lots.map((lot) => lot.persistedId ? getStoredDonation(lot.persistedId) : undefined));
  if (process.env.DATABASE_URL && records.some((record) => record?.status !== "pending")) {
    return error("Lote indisponível para planejamento.");
  }
  const stored = records.filter((record) => record !== undefined);
  const ids = stored.map((record) => record.id);
  if (new Set(ids).size !== ids.length) return error("O mesmo lote aparece mais de uma vez.", 400);
  const scenario = stored[0]?.scenarioId ?? stored[0]?.id;
  if (stored.some((record) => (record.scenarioId ?? record.id) !== scenario)) {
    return error("Os lotes pertencem a cenários diferentes.", 400);
  }

  const stops = lots.map((lot, index) => {
    const record = records[index];
    const donorIndex = record ? Number(record.donorId.slice(-2)) - 1 : lot.donorIndex ?? 0;
    return {
      lotId: record?.id ?? lot.id,
      donor: donors[donorIndex] ?? donors[0],
      portions: record?.portions ?? lot.portions,
      mode: record?.deliveryMode ?? lot.delivery_mode,
      expiresAt: record?.expiresAt.toISOString() ?? lot.expiresAt,
      express: record ? record.description.split(":")[0] === examples.express.label : lot.example === "express",
    };
  });
  const pickup = stops[0].mode === "municipal_pickup";
  if (stops.length > 1 && stops.some((stop) => stop.express || stop.mode !== "municipal_pickup")) {
    return error("Rotas expressas e entregas diretas são planejadas por lote.", 400);
  }
  const now = new Date().toISOString();
  if (stops.some((stop) => !canDeliver(stop.expiresAt, now))) return error("Um lote já venceu.");

  const portions = stops.reduce((sum, stop) => sum + stop.portions, 0);
  const origin = stops[0].donor.coordinates;
  const via = stops.slice(1).map((stop) => stop.donor.coordinates);
  const lastOrigin = via[via.length - 1] ?? origin;
  const available = (point: typeof destinations[number]) =>
    point.demand - (scenario ? 0 : (input.allocated?.[point.name] ?? 0));
  const preferred = lots.every((lot) => lot.preferredDestination === input.preferredDestination)
    ? destinations[input.preferredDestination ?? -1]
    : undefined;
  const candidates = destinations.filter((point) => available(point) >= portions).sort((a, b) =>
    Number(b === preferred) - Number(a === preferred) ||
    estimateRoute(lastOrigin, a.coordinates).distance - estimateRoute(lastOrigin, b.coordinates).distance || available(b) - available(a)
  );
  if (!candidates.length) return error("Nenhum ponto tem capacidade para os lotes.");

  for (const destination of candidates) {
    const route = await getRoute(origin, destination.coordinates, ...via);
    const serviceSeconds = pickup ? (stops.length + 1) * 300 : 300;
    const dropoffAt = new Date(Date.now() + (route.duration + serviceSeconds) * 1000).toISOString();
    if (stops.some((stop) => !canDeliver(stop.expiresAt, dropoffAt))) continue;
    if (scenario && !await storeRoute(ids, scenario, route, destination, new Date(dropoffAt), pickup)) continue;
    return Response.json({
      ...route,
      destination: destination.name,
      dropoffAt,
      stops: [
        ...(pickup ? stops.map((stop) => ({ action: "pickup", name: stop.donor.name, lotId: stop.lotId })) : []),
        { action: "dropoff", name: destination.name, lotIds: stops.flatMap((stop) => stop.lotId ? [stop.lotId] : []) },
      ],
    });
  }
  return error("Nenhum destino disponível atende ao prazo e à capacidade dos lotes.");
}
