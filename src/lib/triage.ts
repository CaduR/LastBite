import "server-only";
import { z } from "zod";
import { examples } from "./demo";

type Example = keyof typeof examples;
const responseSchema = z.object({
  candidates: z.array(z.object({ content: z.object({ parts: z.array(z.object({
    text: z.string().trim().min(1).max(180),
  })).min(1) }) })).min(1),
});
const cache = new Map<Example, { until: number; result: Promise<string | undefined> }>();

async function explain(example: Example, token: string, model: string) {
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": token },
      signal: AbortSignal.timeout(2500),
      body: JSON.stringify({
        contents: [{ parts: [{ text: `Reescreva em português, em uma frase de até 150 caracteres, apenas esta justificativa de uma simulação logística fictícia. Não afirme segurança alimentar, não acrescente orientações e não altere o sentido: ${examples[example].reason}` }] }],
        generationConfig: { maxOutputTokens: 160 },
      }),
    });
    if (!response.ok) return;
    const result = responseSchema.safeParse(await response.json());
    if (result.success) return result.data.candidates[0].content.parts[0].text;
  } catch {
    // The deterministic scenario remains available during provider failures.
  }
}

export async function getTriage(example: Example) {
  const fallback = examples[example];
  const token = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!token || !model) return fallback;
  let cached = cache.get(example);
  if (!cached || Date.now() >= cached.until) {
    cached = { until: Date.now() + 300_000, result: explain(example, token, model) };
    cache.set(example, cached);
  }
  const explanation = await cached.result;
  return explanation ? { ...fallback, explanation } : fallback;
}
