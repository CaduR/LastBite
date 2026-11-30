import { z } from "zod";
import { actions, offerInput, participantInput } from "@/lib/pilot";
import { changePilotOffer, createPilotOffer, getPilotActor, inviteParticipant, readPilot, revokeParticipant } from "@/db/pilot-store";
import { logger } from "@/lib/logger";

const command = z.discriminatedUnion("type", [
  z.object({ type: z.literal("invite"), participant: participantInput }),
  z.object({ type: z.literal("revoke"), id: z.uuid() }),
  z.object({ type: z.literal("offer"), offer: offerInput }),
  z.object({ type: z.literal("transition"), id: z.uuid(), action: z.enum(actions) }),
]);

function reply(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

async function withActor(request: Request, handler: (actor: NonNullable<Awaited<ReturnType<typeof getPilotActor>>>) => Promise<Response>) {
  if (!process.env.DATABASE_URL) return reply({ error: "Operação de Bauru indisponível. Banco ainda não configurado." }, 503);
  const token = request.headers.get("authorization")?.match(/^Bearer ([A-Za-z0-9_-]{32,128})$/)?.[1];
  if (!token) return reply({ error: "Informe uma chave de acesso válida." }, 401);
  try {
    const actor = await getPilotActor(token);
    if (!actor) return reply({ error: "Chave inválida ou revogada." }, 401);
    return await handler(actor);
  } catch (error) {
    logger.error({ code: (error as NodeJS.ErrnoException).code }, "Pilot operation request failed");
    return reply({ error: "Operação temporariamente indisponível." }, 503);
  }
}

export function GET(request: Request) {
  return withActor(request, async (actor) => reply(await readPilot(actor)));
}

export function POST(request: Request) {
  return withActor(request, async (actor) => {
    const data = command.safeParse(await request.json().catch(() => null));
    if (!data.success) return reply({ error: "Confira os dados e o horário informado." }, 400);
    switch (data.data.type) {
      case "invite":
        if (actor.role !== "operator") return reply({ error: "A Central gerencia os convites." }, 403);
        return reply(await inviteParticipant(data.data.participant), 201);
      case "revoke":
        if (actor.role !== "operator") return reply({ error: "A Central gerencia os convites." }, 403);
        await revokeParticipant(data.data.id);
        return reply({ ok: true });
      case "offer":
        if (actor.role !== "restaurant") return reply({ error: "Apenas restaurantes podem registrar ofertas." }, 403);
        return await createPilotOffer(actor, data.data.offer)
          ? reply({ ok: true }, 201) : reply({ error: "Receptor indisponível ou janela encerrada." }, 409);
      case "transition":
        return await changePilotOffer(actor, data.data.id, data.data.action)
          ? reply({ ok: true }) : reply({ error: "A oferta mudou ou esta ação não está disponível para sua conta. Atualize a lista." }, 409);
    }
  });
}
