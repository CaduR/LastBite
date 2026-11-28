import { z } from "zod";
import { canDeliver, destinations, donationInput, donor } from "@/lib/demo";
import { getRoute } from "@/lib/osrm";

const requestSchema = donationInput.extend({ expiresAt: z.iso.datetime() });
export async function POST(request: Request) {
  const input = requestSchema.safeParse(await request.json().catch(() => null));
  if (!input.success || input.data.example !== "accepted") {
    return Response.json({ error: "Selecione uma doação aceita na simulação." }, { status: 400 });
  }
  const destination = destinations.find((point) => point.demand >= input.data.portions);
  if (!destination) return Response.json({ error: "Nenhum ponto tem capacidade para o lote." }, { status: 409 });
  const route = await getRoute(donor.coordinates, destination.coordinates);
  const pickup = input.data.delivery_mode === "municipal_pickup";
  const dropoffAt = new Date(Date.now() + (route.duration + (pickup ? 600 : 300)) * 1000).toISOString();
  if (!canDeliver(input.data.expiresAt, dropoffAt)) {
    return Response.json({ error: "O lote venceria antes da entrega prevista." }, { status: 409 });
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
