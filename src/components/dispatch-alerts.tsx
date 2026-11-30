"use client";

import Link from "next/link";
import { delayedArrival, expiry, transportStatus } from "@/lib/transport";
import { assignmentFor, useAssignments } from "./transport-state";
import { lotLabel, lotOrigin, type Lot } from "./workspace-state";

export function DispatchAlerts({ lots, now, onSelect }: { lots: Lot[]; now: number; onSelect: (id: string) => void }) {
  const assignments = useAssignments();
  if (!now || !lots.length) return null;
  const alerts = lots.flatMap((lot) => {
    if (!lot.route || lot.delivered) return [];
    const assignment = assignmentFor(assignments, lot);
    const status = transportStatus(lot, now, assignment);
    const collected = status === "Em trânsito" || status === "A caminho";
    const deadline = expiry(lot);
    const forecast = delayedArrival(lot, now, assignment);
    const reason = deadline < now ? "Janela encerrada sem recebimento"
      : forecast > deadline ? "Previsão após o limite do lote"
        : status === "Precisa de substituição" ? "Precisa de substituição"
          : !collected && deadline - forecast <= 15 * 60_000 ? "Coleta pendente com até 15 min de folga"
            : status === "Sem responsável" ? "Rota sem responsável"
              : null;
    return reason ? [{ lot, reason }] : [];
  }).sort((a, b) => expiry(a.lot) - expiry(b.lot));

  return (
    <section className="ui-card" aria-labelledby="dispatch-alerts">
      <h2 id="dispatch-alerts" className="ui-card-title">Atenção da Central</h2>
      {!alerts.length && <p>Nenhuma exceção de transporte no cenário.</p>}
      {alerts.length > 0 && (
        <ul className="lot-list">{alerts.map(({ lot, reason }) => (
          <li className="state-panel" key={lot.id}>
            <strong>{reason}</strong>
            <span>{lotLabel(lot)} · {lotOrigin(lot)}</span>
            <div className="action-row">
              <a className="btn btn-secondary" href={`#lote-${lot.id}`} onClick={() => onSelect(lot.id)}>Ver lote</a>
              {expiry(lot) >= now && lot.delivery_mode === "municipal_pickup" && <Link className="btn btn-secondary" href="/transporte">Abrir transporte</Link>}
            </div>
          </li>
        ))}</ul>
      )}
    </section>
  );
}
