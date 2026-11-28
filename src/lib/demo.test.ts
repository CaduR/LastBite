import { afterEach, expect, it, vi } from "vitest";
import { POST as triage } from "@/app/api/triage/route";
import { POST as routes } from "@/app/api/routes/route";

vi.mock("server-only", () => ({}));
afterEach(() => vi.unstubAllGlobals());

function request(body: unknown) {
  return new Request("http://localhost", { method: "POST", body: JSON.stringify(body) });
}
const accepted = { example: "accepted", portions: 30, delivery_mode: "municipal_pickup" };

it("triages both fixtures and rejects invalid portion counts", async () => {
  expect(await (await triage(request(accepted))).json()).toMatchObject({ accepted: true });
  expect(await (await triage(request({ ...accepted, example: "rejected" }))).json()).toMatchObject({ accepted: false });
  expect((await triage(request({ ...accepted, portions: 0 }))).status).toBe(400);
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
