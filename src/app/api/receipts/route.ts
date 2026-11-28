import { z } from "zod";
import { confirmStoredDonation } from "@/db/demo-store";

export async function POST(request: Request) {
  const input = z.object({ persistedId: z.uuid() }).safeParse(await request.json().catch(() => null));
  if (!input.success || !process.env.DATABASE_URL) {
    return Response.json({ error: "Recebimento indisponível." }, { status: 400 });
  }
  if (!await confirmStoredDonation(input.data.persistedId)) {
    return Response.json({ error: "Lote expirado ou sem rota." }, { status: 409 });
  }
  return Response.json({ delivered: true });
}
