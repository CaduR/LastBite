import "server-only";
import { z } from "zod";
import { examples } from "./demo";

type Example = keyof typeof examples;
const responseSchema = z.object({
  candidates: z.array(z.object({ content: z.object({ parts: z.array(z.object({
    text: z.string().trim().min(1).max(1500),
  })).min(1) }) })).min(1),
});
const assessment = z.object({
  accepted: z.boolean(),
  risk: z.enum(["baixo", "moderado", "alto"]),
  minutes: z.number().int().min(0).max(120),
  transport: z.string().trim().min(1).max(150),
  reason: z.string().trim().min(1).max(180),
});
const cache = new Map<Example, { until: number; result: Promise<z.infer<typeof assessment> | undefined> }>();

async function explain(example: Example, token: string, model: string) {
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": token },
      signal: AbortSignal.timeout(2500),
      body: JSON.stringify({
        contents: [{ parts: [{ text: `Avalie somente este caso sintético fictício para uma demo logística: ${JSON.stringify(examples[example])}. Retorne JSON com accepted (boolean), risk (baixo, moderado ou alto), minutes (inteiro até 120), transport (até 150 caracteres), reason (até 180 caracteres). Descreva só o cenário simulado. Não declare segurança alimentar real. Não aprove cenário inicialmente bloqueado nem aumente a janela original.` }] }],
        generationConfig: { maxOutputTokens: 512, responseMimeType: "application/json" },
      }),
    });
    if (!response.ok) return;
    const result = responseSchema.safeParse(await response.json());
    if (!result.success) return;
    const parsed = assessment.safeParse(JSON.parse(result.data.candidates[0].content.parts[0].text));
    if (parsed.success) return parsed.data;
  } catch {
    // The deterministic scenario remains available during provider failures.
  }
}

export async function getTriage(example: Example) {
  const fallback = examples[example];
  const token = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!token || !model || (example !== "accepted" && example !== "rejected")) return fallback;
  let cached = cache.get(example);
  if (!cached || Date.now() >= cached.until) {
    cached = { until: Date.now() + 300_000, result: explain(example, token, model) };
    cache.set(example, cached);
  }
  const classified = await cached.result;
  if (!classified || !fallback.accepted) return fallback;
  const accepted = classified.accepted && classified.minutes > 0;
  return {
    ...classified, label: fallback.label, accepted,
    minutes: accepted ? Math.min(classified.minutes, fallback.minutes) : 0,
  };
}
