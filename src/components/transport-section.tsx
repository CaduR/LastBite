"use client";

import Link from "next/link";
import { useState } from "react";
import { carriers, delayedArrival, expiry, routeKey, transportLotId, transportStatus, type Carrier, type TransportAction } from "@/lib/transport";
import { assignmentFor, updateTransport, useAssignments } from "./transport-state";
import { lotLabel, lotOrigin, timeFormatter, type Lot } from "./workspace-state";

export function TransportSection({ lots, now }: { lots: Lot[]; now: number }) {
  const [carrier, setCarrier] = useState<Carrier>(carriers[0]);
  const [feedback, setFeedback] = useState("");
  const assignments = useAssignments();
  const groups = new Map<string, Lot[]>();

  for (const lot of lots) {
    if (!lot.route || lot.delivery_mode !== "municipal_pickup") continue;
    const key = routeKey(lot);
    const group = groups.get(key) ?? [];
    group.push(lot);
    groups.set(key, group);
  }

  function act(group: Lot[], action: TransportAction) {
    try {
      updateTransport(group, routeKey(group[0]), action);
      setFeedback({ claim: "Rota assumida.", release: "Rota disponível para outra equipe.", pickup: "Coleta registrada." }[action.type]);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "A ação não pôde ser registrada.");
    }
  }

  return (
    <section className="ui-card task-card" aria-labelledby="transport-title">
      <h2 id="transport-title" className="ui-card-title">Rotas de coleta municipal</h2>
      <p className="ui-card-subtitle">Escolha uma equipe fictícia. As ações de transporte são simuladas nesta aba.</p>
      <label className="field">Equipe de transporte
        <select value={carrier} onChange={(event) => {
          const team = carriers.find((item) => item === event.target.value);
          if (team) setCarrier(team);
        }}>{carriers.map((team) => <option key={team}>{team}</option>)}</select>
      </label>
      <p className="action-status" role="status">{feedback}</p>
      {!groups.size && <div className="state-panel"><p>Planeje uma rota de coleta municipal na Central.</p><Link className="btn btn-primary" href="/central">Abrir Central</Link></div>}
      {[...groups].map(([key, group]) => {
        const first = group[0];
        const route = first.route;
        if (!route) return null;
        const assignment = assignmentFor(assignments, first);
        const order = route.stops.flatMap((stop) => stop.action === "pickup" && stop.lotId ? [stop.lotId] : []);
        const ordered = group.toSorted((a, b) => order.indexOf(a.persistedId ?? a.id) - order.indexOf(b.persistedId ?? b.id));
        const active = ordered.filter((lot) => !lot.delivered && expiry(lot) >= now);
        const next = active.find((lot) => !assignment?.picked.includes(transportLotId(lot)));
        const atRisk = ordered.some((lot) => !lot.delivered && delayedArrival(lot, now, assignment) > expiry(lot));
        const mine = assignment?.carrier === carrier;
        return (
          <article className="state-panel" key={key}>
            <h3>{route.destination}</h3>
            <p>{assignment?.carrier ?? (assignment?.replacement ? "Precisa de substituição" : "Sem responsável")} · {group.reduce((sum, lot) => sum + lot.portions, 0)} porções</p>
            <ol className="stop-list">
              {ordered.map((lot) => <li key={lot.id}>{lotOrigin(lot)} · {lotLabel(lot)} · {transportStatus(lot, now, assignment)} · Limite às {timeFormatter.format(expiry(lot))}</li>)}
            </ol>
            {atRisk && <p>A previsão de chegada supera a janela de pelo menos um lote.</p>}
            <div className="action-row">
              {!assignment?.carrier && active.length > 0 && <button className="btn btn-primary" disabled={atRisk || !now} onClick={() => act(ordered, { type: "claim", carrier })}>Assumir rota</button>}
              {mine && next && <button className="btn btn-primary" disabled={delayedArrival(next, now) > expiry(next)} onClick={() => act(ordered, { type: "pickup", carrier, lotId: next.id })}>Registrar coleta em {lotOrigin(next)}</button>}
              {mine && next && !assignment?.picked.length && <button className="btn btn-secondary" onClick={() => act(ordered, { type: "release", carrier })}>Pedir substituição</button>}
              {active.filter((lot) => assignment?.picked.includes(transportLotId(lot))).map((lot) => <Link key={lot.id} className="btn btn-secondary" href={`/recebimento#lote-${lot.id}`}>Ver entrega de {lotLabel(lot)}</Link>)}
            </div>
          </article>
        );
      })}
    </section>
  );
}
