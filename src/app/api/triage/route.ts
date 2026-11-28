import { donationInput } from "@/lib/demo";
import { getTriage } from "@/lib/triage";
import { storeDonation } from "@/db/demo-store";

export async function POST(request: Request) {
  const input = donationInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Escolha um cenário e informe de 1 a 120 porções." }, { status: 400 });

  const result = await getTriage(input.data.example);
  const expiresAt = new Date(Date.now() + result.minutes * 60_000);
  const persistedId = await storeDonation(input.data, result.label, result.accepted, expiresAt);
  return Response.json({
    ...result,
    expiresAt: expiresAt.toISOString(),
    persistedId,
  });
}
