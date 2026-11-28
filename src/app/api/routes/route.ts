import { z } from "zod";
import { canDeliver, destinations, donationInput, donor } from "@/lib/demo";
import { getRoute } from "@/lib/osrm";
import { getStoredDonation, storeRoute } from "@/db/demo-store";

const requestSchema = donationInput.extend({ expiresAt: z.iso.datetime(), persistedId: z.uuid().optional() });
export async function POST(request: Request) {
  const input = requestSchema.safeParse(await request.json().catch(() => null));
  if (!input.success || input.data.example !== "accepted") {
    return Response.json({ error: "Selecione uma doação aceita na simulação." }, { status: 400 });
  }
  const stored = input.data.persistedId ? await getStoredDonation(input.data.persistedId) : undefined;
  if (process.env.DATABASE_URL && (!stored || stored.status !== "pending")) {
    return Response.json({ error: "Lote indisponível para planejamento." }, { status: 409 });
  }
  const destination = destinations.find((point) => point.demand >= (stored?.portions ?? input.data.portions));
  if (!destination) return Response.json({ error: "Nenhum ponto tem capacidade para o lote." }, { status: 409 });
  const route = await getRoute(donor.coordinates, destination.coordinates);
  const pickup = (stored?.deliveryMode ?? input.data.delivery_mode) === "municipal_pickup";
  const dropoffAt = new Date(Date.now() + (route.duration + (pickup ? 600 : 300)) * 1000).toISOString();
  if (!canDeliver(stored?.expiresAt.toISOString() ?? input.data.expiresAt, dropoffAt)) {
    return Response.json({ error: "O lote venceria antes da entrega prevista." }, { status: 409 });
  }
  if (stored && !await storeRoute(stored.id, route, destination, new Date(dropoffAt), pickup)) {
    return Response.json({ error: "O lote já tem uma rota." }, { status: 409 });
  }
  return Response.json({
    ...route,
    destination: destination.name,
    dropoffAt,
    stops: [
      ...(pickup ? [{ action: "pickup", name: donor.name }] : []),
      { action: "dropoff", name: destination.name },
    ],
  });
}
