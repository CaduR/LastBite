import { donationInput } from "@/lib/demo";
import { getTriage } from "@/lib/triage";
import { storeDonation } from "@/db/demo-store";

export async function POST(request: Request) {
  const input = donationInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Escolha um cenário e informe de 1 a 120 porções." }, { status: 400 });

  const now = Date.now();
  const prepared = input.data.preparedAt ? new Date(input.data.preparedAt) : new Date(now);
  if (prepared.getTime() > now) return Response.json({ error: "O horário de preparo precisa ser anterior ou igual ao horário atual." }, { status: 400 });
  const result = await getTriage(input.data.example);
  const expiresAt = new Date(prepared.getTime() + result.minutes * 60_000);
  const accepted = result.accepted && expiresAt.getTime() > Date.now();
  const expired = result.accepted && !accepted;
  const persistedId = await storeDonation(input.data, result.label, accepted, expiresAt, prepared);
  return Response.json({
    ...result,
    accepted,
    ...(expired ? { reason: "A janela simulada já expirou.", transport: "Bloquear encaminhamento no cenário." } : {}),
    expiresAt: expiresAt.toISOString(),
    persistedId,
  });
}
