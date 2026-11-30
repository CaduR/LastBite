import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { and, desc, eq, inArray, or } from "drizzle-orm";
import { type z } from "zod";
import { allowedPilotActions, nextPilotState, type offerInput, type participantInput, type PilotAction, type PilotActor, type PilotOffer } from "@/lib/pilot";
import { getDb } from "./index";
import { pilotEvents, pilotOffers, pilotParticipants } from "./schema/pilot";

const publicAccount = { id: pilotParticipants.id, role: pilotParticipants.role, name: pilotParticipants.name, address: pilotParticipants.address };
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const serialize = (row: typeof pilotOffers.$inferSelect): PilotOffer => ({
  ...row, availableAt: row.availableAt.toISOString(), until: row.until.toISOString(),
});

export async function getPilotActor(token: string): Promise<PilotActor | undefined> {
  if (!/^[a-zA-Z0-9_-]{32,128}$/.test(token)) return;
  const admin = process.env.LASTBITE_PILOT_ADMIN_KEY;
  if (admin && admin.length >= 32 && timingSafeEqual(Buffer.from(digest(admin)), Buffer.from(digest(token)))) {
    return { id: "operator", name: "Central de Bauru", role: "operator", address: "Bauru, SP" };
  }
  const [actor] = await getDb().select(publicAccount).from(pilotParticipants)
    .where(and(eq(pilotParticipants.tokenHash, digest(token)), eq(pilotParticipants.active, true)));
  return actor;
}

export async function inviteParticipant(input: z.infer<typeof participantInput>) {
  const token = randomBytes(32).toString("base64url");
  const [participant] = await getDb().insert(pilotParticipants).values({ ...input, tokenHash: digest(token) }).returning(publicAccount);
  return { participant, token };
}

export async function revokeParticipant(id: string) {
  await getDb().update(pilotParticipants).set({ active: false }).where(eq(pilotParticipants.id, id));
}

export async function readPilot(actor: PilotActor) {
  const db = getDb();
  const filter = actor.role === "restaurant" ? eq(pilotOffers.restaurantId, actor.id)
    : actor.role === "receiver" ? eq(pilotOffers.receiverId, actor.id)
      : actor.role === "carrier" ? or(eq(pilotOffers.carrierId, actor.id), and(eq(pilotOffers.state, "accepted"), eq(pilotOffers.mode, "municipal_pickup")))
        : undefined;
  const rows = await db.select().from(pilotOffers).where(filter).orderBy(desc(pilotOffers.createdAt)).limit(100);
  const relatedIds = [...new Set(rows.flatMap((offer) => [offer.restaurantId, offer.receiverId, ...(offer.carrierId ? [offer.carrierId] : [])]))];
  const visible = relatedIds.length ? inArray(pilotParticipants.id, relatedIds) : undefined;
  const participants = actor.role === "operator" || actor.role === "restaurant" || visible
    ? await db.select({ ...publicAccount, active: pilotParticipants.active }).from(pilotParticipants).where(
      actor.role === "operator" ? undefined : actor.role === "restaurant" ? or(visible, and(eq(pilotParticipants.role, "receiver"), eq(pilotParticipants.active, true))) : visible,
    ) : [];
  const events = rows.length ? await db.select().from(pilotEvents).where(inArray(pilotEvents.offerId, rows.map((row) => row.id))).orderBy(pilotEvents.at) : [];
  return { actor, participants, offers: rows.map(serialize), events };
}

export async function createPilotOffer(actor: PilotActor, input: z.infer<typeof offerInput>) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const [receiver] = await tx.select({ id: pilotParticipants.id }).from(pilotParticipants)
      .where(and(eq(pilotParticipants.id, input.receiverId), eq(pilotParticipants.role, "receiver"), eq(pilotParticipants.active, true))).for("share");
    if (!receiver || Date.parse(input.until) <= Date.now()) return false;
    const [offer] = await tx.insert(pilotOffers).values({
      ...input, restaurantId: actor.id, availableAt: new Date(input.availableAt), until: new Date(input.until),
    }).returning({ id: pilotOffers.id });
    await tx.insert(pilotEvents).values({ offerId: offer.id, actorName: actor.name, state: "offered" });
    return true;
  });
}

export async function changePilotOffer(actor: PilotActor, id: string, action: PilotAction) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const [row] = await tx.select().from(pilotOffers).where(eq(pilotOffers.id, id)).for("update");
    if (!row || !allowedPilotActions(serialize(row), actor, Date.now()).includes(action)) return false;
    const state = nextPilotState[action];
    await tx.update(pilotOffers).set({ state, carrierId: action === "claim" ? actor.id : action === "release" ? null : row.carrierId }).where(eq(pilotOffers.id, id));
    await tx.insert(pilotEvents).values({ offerId: id, actorName: actor.name, state });
    return true;
  });
}
