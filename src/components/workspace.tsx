"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { destinations, donationInput, donors, examples, type Donation, type DonationInput } from "@/lib/demo";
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
type Lot = Donation & { id: string; createdAt?: number; deliveredAt?: number; persistedId?: string; route?: PlannedRoute; delivered?: boolean };
const storageKey = "lastbite:lots";
const empty = "[]";
const panelCopy = {
  central: { eyebrow: "PAINEL OPERACIONAL", title: "Central logística", description: "Acompanhe ofertas, encontre destinos e organize entregas dentro do prazo." },
  doador: { eyebrow: "ÁREA DA EMPRESA", title: "Registrar excedente", description: "Descreva um lote fictício para avaliar elegibilidade e iniciar a redistribuição." },
  recebimento: { eyebrow: "ÁREA DA ORGANIZAÇÃO", title: "Recebimento e estoque", description: "Acompanhe as entregas planejadas e registre a chegada no ponto de distribuição." },
} as const;
const subscribeToHydration = () => () => {};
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

function register(input: DonationInput) {
  return request<{ accepted: boolean; reason: string; expiresAt: string; persistedId?: string; risk: string; transport: string; minutes: number }>("/api/triage", input);
}

function toLot(input: DonationInput, result: Awaited<ReturnType<typeof register>>): Lot {
  return { ...input, id: crypto.randomUUID(), createdAt: Date.now(), expiresAt: result.expiresAt, persistedId: result.persistedId };
}

function allocations(lots: Lot[], except: string) {
  const totals: Record<string, number> = {};
  for (const lot of lots) {
    if (lot.id === except || !lot.route) continue;
    const point = lot.route.destination;
    totals[point] = (totals[point] ?? 0) + lot.portions;
  }
  return totals;
}

export default function Workspace({ panel }: { panel: "central" | "doador" | "recebimento" }) {
  const ready = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const [example, setExample] = useState<DonationInput["example"]>("accepted");
  const [portions, setPortions] = useState(30);
  const [mode, setMode] = useState<DonationInput["delivery_mode"]>("municipal_pickup");
  const [donorIndex, setDonorIndex] = useState(0);
  const [description, setDescription] = useState("");
  const [preparedAt, setPreparedAt] = useState("");
  const snapshot = useSyncExternalStore(subscribe, () => sessionStorage.getItem(storageKey) ?? empty, () => empty);
  const lots: Lot[] = JSON.parse(snapshot);
  const [selected, setSelected] = useState("");
  const visibleLots = panel === "recebimento" ? lots.filter((lot) => lot.route) : lots;
  const donation = visibleLots.find((lot) => lot.id === selected) ?? visibleLots[0];
  const route = donation?.route;
  const delivered = donation?.delivered;
  const received = lots.filter((lot) => lot.delivered);
  const receivedPortions = received.reduce((sum, lot) => sum + lot.portions, 0);
  const elapsed = received.flatMap((lot) => lot.createdAt && lot.deliveredAt ? [(lot.deliveredAt - lot.createdAt) / 60_000] : []);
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
      const input = {
        example, portions, delivery_mode: mode, donorIndex, scenarioId: lots[0]?.scenarioId ?? crypto.randomUUID(),
        description: description.trim() || undefined,
        preparedAt: preparedAt ? new Date(preparedAt).toISOString() : undefined,
      };
      const result = await register(input);
      if (result.accepted) {
        saveLots([toLot(input, result), ...lots]);
      }
      setMessage(`${result.accepted ? `Oferta aceita. Janela simulada: ${result.minutes} min.` : "Oferta recusada."} Risco simulado: ${result.risk}. ${result.reason} ${result.transport}`);
    });
  }

  function optimize() {
    void run(async () => {
      const pending = lots.filter((lot) => !lot.route).sort((a, b) => a.expiresAt.localeCompare(b.expiresAt));
      let updated = lots;
      let planned = 0;
      for (const lot of pending) {
        if (updated.find((item) => item.id === lot.id)?.route) continue;
        const companion = lot.delivery_mode === "municipal_pickup" && lot.example !== "express"
          ? updated.find((item) => item.id !== lot.id && examples[item.example].risk === "baixo" && !item.route && item.delivery_mode === "municipal_pickup" && item.portions + lot.portions <= 120)
          : undefined;
        try {
          const payload = { ...lot, allocated: allocations(updated, lot.id) };
          let group = [lot.id];
          let route: PlannedRoute;
          if (companion) {
            try {
              route = await request<PlannedRoute>("/api/routes", { ...payload, companions: [companion] });
              group = [...group, companion.id];
            } catch {
              route = await request<PlannedRoute>("/api/routes", payload);
            }
          } else {
            route = await request<PlannedRoute>("/api/routes", payload);
          }
          updated = updated.map((item) => group.includes(item.id) ? { ...item, route } : item);
          saveLots(updated);
          planned += group.length;
        } catch {
          // Keep infeasible lots available for review in the queue.
        }
      }
      setMessage(`${planned} de ${pending.length} lotes receberam rota. Os restantes seguem na fila.`);
    });
  }

  function plan() {
    if (!donation) return;
    void run(async () => {
      const planned = await request<PlannedRoute>("/api/routes", { ...donation, allocated: allocations(lots, donation.id) });
      saveLots(lots.map((lot) => lot.id === donation.id ? { ...lot, route: planned } : lot));
      setMessage("Rota planejada. Confirme a entrega no painel de recebimento.");
    });
  }

  return (
    <main id="main-content" tabIndex={-1} className={`min-h-dvh bg-[#f4f4e7] text-emerald-950 workspace workspace-${panel}`}>
      <header className="workspace-header bg-emerald-950 px-6 py-10 text-white">
        <div className="mx-auto max-w-6xl">
          <div className="workspace-brand"><Link href="/" className="workspace-wordmark"><span className="workspace-mark">L</span>lastbite<span>.</span></Link><span className="workspace-demo"><i /> AMBIENTE DE DEMONSTRAÇÃO</span></div>
          <nav aria-label="Áreas do LastBite" className="mt-6 flex flex-wrap gap-3">
            <Link href="/" className="rounded-lg border border-white/50 px-4 py-2">Início</Link>
            {([["central", "/central", "Central logística"], ["doador", "/doador", "Empresa doadora"], ["recebimento", "/recebimento", "ONG / recebimento"]] as const).map(([id, href, title]) => (
              <Link key={id} href={href} aria-current={panel === id ? "page" : undefined} className={panel === id ? "rounded-lg bg-white px-4 py-2 font-bold text-emerald-950" : "rounded-lg border border-white/50 px-4 py-2"}>{title}</Link>
            ))}
          </nav>
        </div>
      </header>
      <div className="workspace-content mx-auto max-w-6xl space-y-5 px-6 py-8">
        <section className="workspace-intro"><div><p className="eyebrow">{panelCopy[panel].eyebrow}</p><h1>{panelCopy[panel].title}</h1><p>{panelCopy[panel].description}</p></div><span className="workspace-scenario"><i /> Cenário fictício ativo</span></section>
        <div className="workspace-metrics grid gap-3 sm:grid-cols-3" aria-label="Resumo da operação">
          <article className="workspace-metric"><span className="metric-icon">↗</span><div><strong>{lots.filter((lot) => !lot.route).length}</strong><span>Ofertas na fila</span></div></article>
          <article className="workspace-metric"><span className="metric-icon metric-amber">⌁</span><div><strong>{lots.filter((lot) => lot.route && !lot.delivered).length}</strong><span>Rotas aguardando</span></div></article>
          <article className="workspace-metric"><span className="metric-icon metric-blue">✓</span><div><strong>{receivedPortions}</strong><span>Porções recebidas</span></div></article>
        </div>
        {panel === "central" && <p className="text-sm">
          Impacto estimado da simulação: {(receivedPortions * 0.45).toFixed(1)} kg de alimentos, {(receivedPortions * 0.45 * 2.5).toFixed(1)} kg de CO₂e.
          {elapsed.length > 0 && ` Tempo médio até o recebimento: ${Math.round(elapsed.reduce((sum, value) => sum + value, 0) / elapsed.length)} min.`}
        </p>}
        <p role="status" className={`workspace-status min-h-6 font-medium ${message ? "has-message" : ""}`}>{busy ? <><span className="status-spinner" /> Processando…</> : message}</p>
        {panel === "central" && <div className="grid gap-4 lg:grid-cols-[1.35fr_.8fr]">
          <section className={`${card} !space-y-3`} aria-labelledby="queue-title">
            <div className="flex flex-wrap items-end justify-between gap-2"><div><p className="eyebrow !mb-2">OPERAÇÃO DE HOJE</p><h2 id="queue-title" className="text-xl font-bold">Fila de ofertas</h2></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold">{lots.filter((lot) => !lot.delivered).length} em acompanhamento</span></div>
            {lots.length === 0 ? <div className="rounded-xl border border-dashed border-emerald-900/20 px-5 py-7 text-center"><p className="font-semibold">Sua fila começa com uma oferta.</p><p className="mt-1 text-sm text-emerald-950/60">Carregue o cenário fictício para explorar coleta, rota e recebimento.</p><Link href="/doador" className="mt-4 inline-block font-bold text-emerald-800 underline underline-offset-4">Registrar uma oferta →</Link></div> : <ul className="divide-y divide-emerald-950/10">{lots.map((lot, index) => <li key={lot.id}><button type="button" disabled={busy} onClick={() => setSelected(lot.id)} className={`flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left hover:bg-emerald-50 ${selected === lot.id ? "bg-emerald-50" : "bg-transparent"}`}><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-lime-100 text-sm font-bold text-emerald-900">{String(index + 1).padStart(2, "0")}</span><span className="min-w-0 flex-1"><strong className="block truncate text-sm">{donors[lot.donorIndex ?? 0]?.name ?? "Doador sintético"}</strong><span className="text-xs text-emerald-950/60">{lot.portions} porções · vence às {time.format(new Date(lot.expiresAt))}</span></span><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${lot.delivered ? "bg-sky-100 text-sky-800" : lot.route ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-900"}`}>{lot.delivered ? "RECEBIDO" : lot.route ? "EM ROTA" : "NA FILA"}</span></button></li>)}</ul>}
          </section>
          <section className={`${card} !space-y-4`} aria-labelledby="destinations-title"><div><p className="eyebrow !mb-2">CAPACIDADE SINTÉTICA</p><h2 id="destinations-title" className="text-xl font-bold">Pontos de distribuição</h2></div>{destinations.map((point) => { const assigned = lots.filter((lot) => lot.route?.destination === point.name).reduce((sum, lot) => sum + lot.portions, 0); const remaining = Math.max(0, point.demand - assigned); const percent = Math.min(100, Math.round(assigned / Math.max(1, point.demand) * 100)); return <div key={point.name}><div className="flex justify-between gap-3 text-xs"><span className="truncate font-semibold">{point.name}</span><span className="shrink-0 text-emerald-950/60">{remaining} vagas</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-emerald-950/10"><div className="h-full rounded-full bg-emerald-800" style={{ width: `${percent}%` }} /></div></div>; })}<p className="text-[11px] text-emerald-950/55">Demanda e capacidade são fictícias para esta simulação.</p></section>
        </div>}
        <div className="space-y-4">
          {panel !== "doador" && visibleLots.length > 0 && <label className="grid max-w-md gap-1">Selecionar lote
            <select className="rounded border bg-white p-2" value={donation?.id ?? ""} disabled={busy} onChange={(event) => setSelected(event.target.value)}>
              {visibleLots.map((lot, index) => <option key={lot.id} value={lot.id}>Lote {visibleLots.length - index} · {lot.portions} porções · {lot.delivered ? "Recebido" : lot.route ? "Planejado" : "Na fila"}</option>)}
            </select>
          </label>}
          {panel === "doador" && <section className={`${card} workspace-form-card`}>
            <div className="section-title"><span className="section-index">01</span><div><p className="eyebrow !mb-1">NOVA OFERTA</p><h2 className="text-xl font-bold">Detalhes do excedente</h2></div></div>
            <p className="form-lede">Use dados de demonstração para explorar a triagem. O resultado não é autorização sanitária.</p>
            <form onSubmit={submit} className="space-y-4">
              <fieldset disabled={!ready || busy} className="workspace-form-grid grid gap-3">
                <label className="grid gap-1">Estabelecimento doador
                  <select className="rounded border p-2" value={donorIndex} onChange={(event) => setDonorIndex(Number(event.target.value))}>
                    {donors.map((item, index) => <option key={item.name} value={index}>{item.name}</option>)}
                  </select>
                </label>
                <label className="grid gap-1">Cenário sintético
                  <select className="rounded border p-2" value={example} onChange={(e) => {
                    const selected = donationInput.shape.example.safeParse(e.target.value);
                    if (selected.success) setExample(selected.data);
                  }}>
                    {Object.entries(examples).map(([value, fixture]) => <option key={value} value={value}>{fixture.label}</option>)}
                  </select>
                </label>
                <div className="demo-presets">
                  <button type="button" className="preset-card" onClick={() => { setExample("accepted"); setDescription("30 marmitas lacradas de uma cozinha fictícia."); setPortions(30); setPreparedAt(""); }}><span className="preset-check">✓</span><span><strong>Exemplo elegível</strong><small>Oferta pronta para triagem</small></span><span aria-hidden="true">→</span></button>
                  <button type="button" className="preset-card preset-rejected" onClick={() => { setExample("rejected"); setDescription("Refeição fictícia sem registro de preparo."); setPortions(20); setPreparedAt(""); }}><span className="preset-check">!</span><span><strong>Exemplo não elegível</strong><small>Veja como funciona a recusa</small></span><span aria-hidden="true">→</span></button>
                </div>
                <label className="grid gap-1">Descrição fictícia do lote
                  <input className="rounded border p-2" value={description} maxLength={160} onChange={(event) => setDescription(event.target.value)} />
                </label>
                <label className="grid gap-1">Preparo no horário local
                  <input className="rounded border p-2" type="datetime-local" value={preparedAt} onChange={(event) => setPreparedAt(event.target.value)} />
                  <span className="text-sm">Sem horário informado, a simulação usa o momento do cadastro.</span>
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
                <button className={`${button} primary-action`}>Avaliar oferta <span aria-hidden="true">→</span></button>
              </fieldset>
            </form>
            <Link href="/central" className="underline">Abrir fila da Central logística</Link>
          </section>}
          {panel === "central" && <section className={`${card} workspace-route-card`}>
            <div className="section-title"><span className="section-index">02</span><div><p className="eyebrow !mb-1">PLANEJAMENTO DE ENTREGA</p><h2 className="text-xl font-bold">Rota do lote</h2></div></div>
            <RouteMap points={route?.geometry.coordinates} />
            <button className={button} disabled={busy || !lots.some((lot) => !lot.route)} onClick={optimize}>Otimizar fila por vencimento</button>
            <p>{donation ? `${donation.portions} porções · validade simulada até ${time.format(new Date(donation.expiresAt))}` : "Aguardando uma oferta aceita."}</p>
            <button className={button} disabled={!donation || busy || Boolean(route)} onClick={plan}>Planejar rota</button>
            {route && <>
              <p>{(route.distance / 1000).toFixed(1)} km · {Math.ceil(route.duration / 60)} min de deslocamento · {route.estimated ? "Estimativa em linha reta" : "Trajeto OSRM"}</p>
              <p>Entrega prevista às {time.format(new Date(route.dropoffAt))}, dentro da janela do lote.</p>
              <ol className="list-decimal space-y-1 pl-5">
                {route.stops.map((stop, index) => <li key={index}>{stop.action === "pickup" ? "Coleta" : "Entrega"} · {stop.name}</li>)}
              </ol>
              <Link href="/recebimento" className="underline">Abrir painel de recebimento</Link>
            </>}
            {!donation && <p><Link href="/doador" className="underline">Cadastrar uma oferta</Link></p>}
          </section>}
          {panel === "recebimento" && <section className={`${card} workspace-receipt-card`}>
            <div className="section-title"><span className="section-index">03</span><div><p className="eyebrow !mb-1">REGISTRO DE ENTREGA</p><h2 className="text-xl font-bold">Conferir recebimento</h2></div></div>
            {received.length > 0 && <ul className="space-y-1" aria-label="Estoque recebido na simulação">
              {Object.entries(received.reduce<Record<string, number>>((stock, lot) => {
                if (lot.route) stock[lot.route.destination] = (stock[lot.route.destination] ?? 0) + lot.portions;
                return stock;
              }, {})).map(([point, stock]) => <li key={point}>{point} · {stock} porções recebidas</li>)}
            </ul>}
            <div className={`delivery-summary ${route ? "delivery-planned" : "delivery-empty"}`}><span className="delivery-summary-icon">{route ? "⌖" : "…"}</span><div><strong>{route ? route.destination : "Nenhuma entrega prevista"}</strong><span>{route ? `Previsão de chegada às ${time.format(new Date(route.dropoffAt))}` : "Assim que a central planejar uma rota, ela aparecerá aqui."}</span></div></div>
            {!route && <Link className="next-step-link" href="/central"><span>Próxima etapa</span><strong>Acompanhar planejamento logístico <span aria-hidden="true">→</span></strong></Link>}
            <button className={button} disabled={!route || delivered || busy} onClick={() => {
              if (!route || !donation) return;
              if (Date.now() > Date.parse(donation.expiresAt)) {
                setMessage("A janela do lote expirou. Cadastre outra oferta para seguir com a simulação.");
                return;
              }
              void run(async () => {
                if (donation.persistedId) await request("/api/receipts", { persistedId: donation.persistedId });
                saveLots(lots.map((lot) => lot.id === donation.id ? { ...lot, delivered: true, deliveredAt: Date.now() } : lot));
                setMessage("Recebimento simulado confirmado.");
              });
            }}>{delivered ? "✓ Recebimento confirmado" : "Confirmar recebimento →"}</button>
          </section>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">As classificações e os prazos são fictícios. Os dados ficam nesta aba.</p>
          {lots[0]?.persistedId && lots[0].scenarioId && <button type="button" disabled={busy} className="underline" onClick={() => {
            void run(async () => {
              const response = await fetch(`/api/routes?scenario=${lots[0].scenarioId}`, { cache: "no-store" });
              if (!response.ok) throw new Error("Não foi possível consultar o cenário no banco.");
              const restored: Lot[] = await response.json();
              saveLots(restored.map((record) => ({
                ...record,
                id: lots.find((lot) => lot.persistedId === record.persistedId)?.id ?? record.id,
              })));
              setMessage("Cenário atualizado do banco.");
            });
          }}>Atualizar do banco</button>}
          <button type="button" disabled={!ready || busy} className="rounded-lg border border-emerald-900 px-3 py-2 disabled:opacity-45" onClick={() => {
            if (lots.length > 0 && !window.confirm("Reiniciar a demonstração e substituir os lotes desta aba?")) return;
            void run(async () => {
              const scenarioId = crypto.randomUUID();
              const fixtures = (["express", "bakery", "produce", "bakery"] as const).map((fixture, index) => ({
                example: fixture, portions: [30, 45, 70, 90][index], delivery_mode: "municipal_pickup", donorIndex: index, scenarioId,
              } as const));
              const restored = (await Promise.all(fixtures.map(async (input) => {
                const result = await register(input);
                return result.accepted ? toLot(input, result) : undefined;
              }))).filter((lot) => lot !== undefined);
              saveLots(restored);
              setSelected("");
              setMessage(`Cenário reiniciado com ${restored.length} lotes sintéticos aceitos.`);
            });
          }}>{lots.length ? "Reiniciar demonstração" : "Carregar cenário de demonstração"}</button>
        </div>
      </div>
    </main>
  );
}
