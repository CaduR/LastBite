"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { donor, examples, type Donation, type DonationInput } from "@/lib/demo";
import type { RouteEstimate } from "@/lib/osrm";
import RouteMap from "./route-map";

type PlannedRoute = RouteEstimate & {
  destination: string;
  dropoffAt: string;
  stops: { action: string; name: string }[];
};

const time = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });
const card = "space-y-4 rounded-2xl border border-emerald-950/15 bg-white p-6";
const button = "rounded-lg bg-emerald-900 px-4 py-2 font-semibold text-white disabled:opacity-45";
type Lot = Donation & { id: string; persistedId?: string; route?: PlannedRoute; delivered?: boolean };
const storageKey = "lastbite:lots";
const empty = "[]";
function subscribe(listener: () => void) {
  window.addEventListener(storageKey, listener);
  return () => window.removeEventListener(storageKey, listener);
}
function saveLots(lots: Lot[]) {
  sessionStorage.setItem(storageKey, JSON.stringify(lots));
  window.dispatchEvent(new Event(storageKey));
}

async function request<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Serviço indisponível. Tente novamente.");
  return data;
}

export default function Workspace({ panel }: { panel: "central" | "doador" | "recebimento" }) {
  const [example, setExample] = useState<DonationInput["example"]>("accepted");
  const [portions, setPortions] = useState(30);
  const [mode, setMode] = useState<DonationInput["delivery_mode"]>("municipal_pickup");
  const snapshot = useSyncExternalStore(subscribe, () => sessionStorage.getItem(storageKey) ?? empty, () => empty);
  const lots: Lot[] = JSON.parse(snapshot);
  const [selected, setSelected] = useState("");
  const visibleLots = panel === "recebimento" ? lots.filter((lot) => lot.route) : lots;
  const donation = visibleLots.find((lot) => lot.id === selected) ?? visibleLots[0];
  const route = donation?.route;
  const delivered = donation?.delivered;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try { await action(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Falha inesperada."); }
    finally { setBusy(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      const input = { example, portions, delivery_mode: mode };
      const result = await request<{ accepted: boolean; reason: string; expiresAt: string; persistedId?: string; explanation?: string }>("/api/triage", input);
      if (result.accepted) {
        saveLots([{ ...input, id: crypto.randomUUID(), expiresAt: result.expiresAt, persistedId: result.persistedId }, ...lots]);
      }
      setMessage(`${result.accepted ? "Oferta aceita." : "Oferta recusada."} ${result.reason}${result.explanation ? ` Explicação gerada: ${result.explanation}` : ""}`);
    });
  }

  function plan() {
    if (!donation) return;
    void run(async () => {
      const planned = await request<PlannedRoute>("/api/routes", donation);
      saveLots(lots.map((lot) => lot.id === donation.id ? { ...lot, route: planned } : lot));
      setMessage("Rota planejada. Confirme a entrega no painel de recebimento.");
    });
  }

  return (
    <main className="min-h-dvh bg-[#f4f4e7] text-emerald-950">
      <header className="bg-emerald-950 px-6 py-10 text-white">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-5xl font-bold tracking-tight">LastBite</h1>
          <p className="mt-3 text-xl">Redistribuição de excedentes alimentares</p>
          <p className="mt-2 text-emerald-200">Simulação com dados fictícios para o Hack Brasil.</p>
          <nav aria-label="Áreas do LastBite" className="mt-6 flex flex-wrap gap-3">
            {([["central", "/", "Central logística"], ["doador", "/doador", "Doador"], ["recebimento", "/recebimento", "Recebimento"]] as const).map(([id, href, title]) => (
              <Link key={id} href={href} aria-current={panel === id ? "page" : undefined} className={panel === id ? "rounded-lg bg-white px-4 py-2 font-bold text-emerald-950" : "rounded-lg border border-white/50 px-4 py-2"}>{title}</Link>
            ))}
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-6xl space-y-5 px-6 py-8">
        <div className="grid gap-3 sm:grid-cols-3">
          <p className={card}><strong>{lots.filter((lot) => !lot.route).length}</strong> ofertas na fila</p>
          <p className={card}><strong>{lots.filter((lot) => lot.route && !lot.delivered).length}</strong> rotas aguardando recebimento</p>
          <p className={card}><strong>{lots.reduce((total, lot) => total + (lot.delivered ? lot.portions : 0), 0)}</strong> porções recebidas</p>
        </div>
        <p role="status" className="min-h-6 font-medium">{busy ? "Processando…" : message}</p>
        <div className="space-y-4">
          {panel !== "doador" && visibleLots.length > 0 && <label className="grid max-w-md gap-1">Selecionar lote
            <select className="rounded border bg-white p-2" value={donation?.id ?? ""} disabled={busy} onChange={(event) => setSelected(event.target.value)}>
              {visibleLots.map((lot, index) => <option key={lot.id} value={lot.id}>Lote {visibleLots.length - index} · {lot.portions} porções · {lot.delivered ? "Recebido" : lot.route ? "Planejado" : "Na fila"}</option>)}
            </select>
          </label>}
          {panel === "doador" && <section className={card}>
            <h2 className="text-xl font-bold">Doador</h2>
            <p>{donor.name}</p>
            <form onSubmit={submit} className="space-y-4">
              <fieldset disabled={busy} className="grid gap-3">
                <label className="grid gap-1">Cenário sintético
                  <select className="rounded border p-2" value={example} onChange={(e) => setExample(e.target.value === "accepted" ? "accepted" : "rejected")}>
                    <option value="accepted">{examples.accepted.label}</option>
                    <option value="rejected">{examples.rejected.label}</option>
                  </select>
                </label>
                <label className="grid gap-1">Porções
                  <input className="rounded border p-2" required type="number" min={1} max={120} value={portions || ""} onChange={(e) => setPortions(Number(e.target.value))} />
                </label>
                <label className="grid gap-1">Modalidade
                  <select className="rounded border p-2" value={mode} onChange={(e) => setMode(e.target.value === "municipal_pickup" ? "municipal_pickup" : "self_delivery")}>
                    <option value="municipal_pickup">Coleta municipal</option>
                    <option value="self_delivery">Entrega pelo doador</option>
                  </select>
                </label>
                <button className={button}>Avaliar oferta</button>
              </fieldset>
            </form>
            <Link href="/" className="underline">Abrir fila da Central logística</Link>
          </section>}
          {panel === "central" && <section className={card}>
            <h2 className="text-xl font-bold">Central logística</h2>
            <p>{donation ? `${donation.portions} porções · validade simulada até ${time.format(new Date(donation.expiresAt))}` : "Aguardando uma oferta aceita."}</p>
            <button className={button} disabled={!donation || busy || delivered} onClick={plan}>Planejar rota</button>
            {route && <>
              <p>{(route.distance / 1000).toFixed(1)} km · {route.estimated ? "Estimativa em linha reta" : "Trajeto OSRM"}</p>
              <RouteMap points={route.geometry.coordinates} />
              <ol className="list-decimal space-y-1 pl-5">
                {route.stops.map((stop) => <li key={stop.action}>{stop.action === "pickup" ? "Coleta" : "Entrega"} · {stop.name}</li>)}
              </ol>
              <Link href="/recebimento" className="underline">Abrir painel de recebimento</Link>
            </>}
            {!donation && <p><Link href="/doador" className="underline">Cadastrar uma oferta</Link></p>}
          </section>}
          {panel === "recebimento" && <section className={card}>
            <h2 className="text-xl font-bold">Recebimento</h2>
            <p>{route ? `${route.destination} · previsão às ${time.format(new Date(route.dropoffAt))}` : "Aguardando uma rota planejada."}</p>
            <button className={button} disabled={!route || delivered || busy} onClick={() => {
              if (!route || !donation) return;
              if (Date.now() > Date.parse(donation.expiresAt)) {
                setMessage("A janela do lote expirou. Cadastre outra oferta para seguir com a simulação.");
                return;
              }
              void run(async () => {
                if (donation.persistedId) await request("/api/receipts", { persistedId: donation.persistedId });
                saveLots(lots.map((lot) => lot.id === donation.id ? { ...lot, delivered: true } : lot));
                setMessage("Recebimento simulado confirmado.");
              });
            }}>{delivered ? "Recebimento confirmado" : "Confirmar recebimento"}</button>
          </section>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">As classificações e os prazos são fictícios. Os dados ficam nesta aba.</p>
          <button type="button" disabled={busy || !lots.length} className="rounded-lg border border-emerald-900 px-3 py-2 disabled:opacity-45" onClick={() => {
            saveLots([]);
            setSelected("");
            setMessage("Cenário reiniciado.");
          }}>Reiniciar demonstração</button>
        </div>
      </div>
    </main>
  );
}
