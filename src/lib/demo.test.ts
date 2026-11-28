import { afterEach, expect, it, vi } from "vitest";
import { POST as triage } from "@/app/api/triage/route";
import { POST as routes } from "@/app/api/routes/route";

vi.mock("server-only", () => ({}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function request(body: unknown) {
  return new Request("http://localhost", { method: "POST", body: JSON.stringify(body) });
}
const accepted = { example: "accepted", portions: 30, delivery_mode: "municipal_pickup" };

it("triages both fixtures and rejects invalid portion counts", async () => {
  expect(await (await triage(request(accepted))).json()).toMatchObject({ accepted: true });
  expect(await (await triage(request({ ...accepted, example: "rejected" }))).json()).toMatchObject({ accepted: false });
  expect((await triage(request({ ...accepted, portions: 0 }))).status).toBe(400);
});

it("uses structured triage when configured and keeps the deterministic rejection on provider failure", async () => {
  vi.stubEnv("GEMINI_API_KEY", "synthetic-test-key");
  vi.stubEnv("GEMINI_MODEL", "test-model");
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(Response.json({ candidates: [{ content: { parts: [{
      text: JSON.stringify({ accepted: true, risk: "baixo", minutes: 75, transport: "Caixa fictícia.", reason: "Simulação." }),
    }] } }] }))
    .mockRejectedValueOnce(new Error("Provider unavailable")));
  expect(await (await triage(request(accepted))).json()).toMatchObject({ accepted: true, risk: "baixo", minutes: 75 });
  expect(await (await triage(request({ ...accepted, example: "rejected" }))).json()).toMatchObject({ accepted: false, risk: "alto" });
});

it("returns fallback GeoJSON when OSRM fails and rejects expired lots", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("Timed out", "TimeoutError")));
  const response = await routes(request({ ...accepted, expiresAt: new Date(Date.now() + 7_200_000).toISOString() }));
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    estimated: true, geometry: { type: "LineString", coordinates: [expect.any(Array), expect.any(Array)] },
    stops: [{ action: "pickup" }, { action: "dropoff" }],
  });
  expect((await routes(request({ ...accepted, expiresAt: new Date(0).toISOString() }))).status).toBe(409);
});

it("rejects a lot when all distribution points have allocated their demand", async () => {
  const response = await routes(request({
    ...accepted,
    expiresAt: new Date(Date.now() + 7_200_000).toISOString(),
    allocated: {
      "Cozinha Comunitária Bela Vista": 60,
      "Ponto Solidário Centro": 120,
      "Rede Comunitária Oeste": 90,
      "Cozinha Solidária Sul": 75,
    },
  }));
  expect(response.status).toBe(409);
});

it("consolidates normal pickups and rejects an expired companion or express grouping", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("OSRM offline")));
  const expiresAt = new Date(Date.now() + 7_200_000).toISOString();
  const companion = { ...accepted, donorIndex: 1, expiresAt };
  const response = await routes(request({ ...accepted, expiresAt, companions: [companion] }));
  expect(response.status).toBe(200);
  const result = await response.json();
  expect(result.stops.map((stop: { action: string }) => stop.action)).toEqual(["pickup", "pickup", "dropoff"]);
  expect(result.geometry.coordinates).toHaveLength(3);
  expect((await routes(request({ ...accepted, expiresAt, companions: [{ ...companion, expiresAt: new Date(0).toISOString() }] }))).status).toBe(409);
  expect((await routes(request({ ...accepted, expiresAt, companions: [{ ...companion, example: "express" }] }))).status).toBe(400);
});
