import { donationInput, examples } from "@/lib/demo";

export async function POST(request: Request) {
  const input = donationInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Escolha um cenário e informe de 1 a 120 porções." }, { status: 400 });

  // The two fixture responses are precomputed and never call an external provider.
  const result = examples[input.data.example];
  return Response.json({
    ...result,
    expiresAt: new Date(Date.now() + result.minutes * 60_000).toISOString(),
  });
}
