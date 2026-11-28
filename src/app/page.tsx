"use client";

import { useState, type FormEvent } from "react";
import { donor, examples, type Donation, type DonationInput } from "@/lib/demo";
import type { RouteEstimate } from "@/lib/osrm";

type PlannedRoute = RouteEstimate & {
  destination: string;
  dropoffAt: string;
  stops: { action: string; name: string }[];
};

const time = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });
const card = "space-y-4 rounded-2xl border border-emerald-950/15 bg-white p-6";
const button = "rounded-lg bg-emerald-900 px-4 py-2 font-semibold text-white disabled:opacity-45";

async function request<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Serviço indisponível. Tente novamente.");
  return data;
}

export default function Home() {
  const [example, setExample] = useState<DonationInput["example"]>("accepted");
  const [portions, setPortions] = useState(30);
  const [mode, setMode] = useState<DonationInput["delivery_mode"]>("municipal_pickup");
  const [donation, setDonation] = useState<Donation>();
  const [route, setRoute] = useState<PlannedRoute>();
  const [delivered, setDelivered] = useState(false);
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
      const result = await request<{ accepted: boolean; reason: string; expiresAt: string }>("/api/triage", input);
      setDonation(result.accepted ? { ...input, expiresAt: result.expiresAt } : undefined);
      setRoute(undefined);
      setDelivered(false);
      setMessage(`${result.accepted ? "Oferta aceita." : "Oferta recusada."} ${result.reason}`);
    });
  }

  function plan() {
    if (!donation) return;
    void run(async () => {
      setRoute(await request<PlannedRoute>("/api/routes", donation));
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
        </div>
      </header>
      <div className="mx-auto max-w-6xl space-y-5 px-6 py-8">
        <p className="text-lg"><strong>{delivered ? donation?.portions : 0}</strong> porções com recebimento confirmado</p>
        <p role="status" className="min-h-6 font-medium">{busy ? "Processando…" : message}</p>
        <div className="grid gap-4 lg:grid-cols-3">
          <section className={card}>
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
          </section>
          <section className={card}>
            <h2 className="text-xl font-bold">Central logística</h2>
            <p>{donation ? `${donation.portions} porções · validade simulada até ${time.format(new Date(donation.expiresAt))}` : "Aguardando uma oferta aceita."}</p>
            <button className={button} disabled={!donation || busy || delivered} onClick={plan}>Planejar rota</button>
            {route && <>
              <p>{(route.distance / 1000).toFixed(1)} km · {route.estimated ? "Estimativa em linha reta" : "Trajeto OSRM"}</p>
              <ol className="list-decimal space-y-1 pl-5">
                {route.stops.map((stop) => <li key={stop.action}>{stop.action === "pickup" ? "Coleta" : "Entrega"} · {stop.name}</li>)}
              </ol>
            </>}
          </section>
          <section className={card}>
            <h2 className="text-xl font-bold">Recebimento</h2>
            <p>{route ? `${route.destination} · previsão às ${time.format(new Date(route.dropoffAt))}` : "Aguardando uma rota planejada."}</p>
            <button className={button} disabled={!route || delivered || busy} onClick={() => {
              if (!route || !donation) return;
              if (Date.now() > Date.parse(donation.expiresAt)) {
                setMessage("A janela do lote expirou. Cadastre outra oferta para seguir com a simulação.");
                return;
              }
              setDelivered(true);
              setMessage("Recebimento simulado confirmado.");
            }}>{delivered ? "Recebimento confirmado" : "Confirmar recebimento"}</button>
          </section>
        </div>
        <p className="text-sm">As classificações e os prazos são fictícios. O cenário é reiniciado ao recarregar a página.</p>
      </div>
    </main>
  );
}
