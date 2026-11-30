"use client";

import Link from "next/link";
import { delayedArrival, transportStatus, type Assignment } from "@/lib/transport";
import { assignmentFor } from "./transport-state";
import { type Lot, lotLabel, lotOrigin, timeFormatter } from "./workspace-state";

interface ReceiptSectionProps {
  received: Lot[];
  lots: Lot[];
  donation?: Lot;
  onSelect: (id: string) => void;
  now: number;
  busy: boolean;
  progress: string;
  message: string;
  assignments: Record<string, Assignment>;
  onConfirm: () => void;
}

export function ReceiptSection({ received, lots, donation, onSelect, now, busy, progress, message, assignments, onConfirm }: ReceiptSectionProps) {
  const route = donation?.route;
  const statusOf = (lot: Lot) => transportStatus(lot, now, assignmentFor(assignments, lot));
  const status = donation && statusOf(donation);
  const canReceive = status === "A caminho" || status === "Em trânsito";
  const stock = received.reduce<Record<string, number>>((totals, lot) => {
    if (lot.route) totals[lot.route.destination] = (totals[lot.route.destination] ?? 0) + lot.portions;
    return totals;
  }, {});

  return (
    <section className="ui-card task-card" aria-labelledby="receipts-title">
      <h2 id="receipts-title" className="ui-card-title">Entregas do cenário</h2>
      {route && donation ? (
        <>
          <label className="field">
            Lote para consultar
            <select value={donation.id} disabled={busy} onChange={(event) => onSelect(event.target.value)}>
              {(["A caminho", "Em trânsito", "Assumida", "Sem responsável", "Precisa de substituição", "Recebido", "Expirado"] as const).map((group) => {
                const items = lots.filter((lot) => statusOf(lot) === group);
                return items.length > 0 && (
                  <optgroup key={group} label={group === "Recebido" ? "Recebidas" : group === "Expirado" ? "Expiradas" : group}>
                    {items.map((lot) => (
                      <option key={lot.id} value={lot.id}>{lotLabel(lot)} · {lotOrigin(lot)} · {lot.portions} porções · {lot.route?.destination}</option>
                    ))}
                  </optgroup>
                );
              })}
            </select>
          </label>
          <div className="state-panel">
            <span className="status-chip">{status}</span>
            <h3>{route.destination}</h3>
            <p>{lotLabel(donation)} · {lotOrigin(donation)} · {donation.portions} porções</p>
            {canReceive && <p>Chegada estimada às {timeFormatter.format(delayedArrival(donation, now, assignmentFor(assignments, donation)))} · Limite às {timeFormatter.format(new Date(donation.expiresAt))}</p>}
            {status === "Expirado" && <p>A janela estimada do lote terminou às {timeFormatter.format(new Date(donation.expiresAt))}.</p>}
            {donation.delivered && <p>{donation.portions} porções adicionadas ao estoque{donation.deliveredAt && ` às ${timeFormatter.format(new Date(donation.deliveredAt))}`}.</p>}
            {!canReceive && !donation.delivered && status !== "Expirado" && <p>Aguardando o registro da coleta municipal no painel de Transporte.</p>}
            {canReceive && <button className="btn btn-primary" disabled={busy} onClick={onConfirm}>Confirmar recebimento</button>}
          </div>
        </>
      ) : (
        <div className="state-panel">
          <strong>Nenhuma entrega planejada</strong>
          <p>Planeje uma rota na Central para acompanhar o lote aqui.</p>
          <Link className="btn btn-primary" href="/central">Abrir Central</Link>
        </div>
      )}
      <p className="action-status" role="status">{progress || message}</p>
      {Object.keys(stock).length > 0 && (
        <div className="state-panel">
          <h3>Estoque confirmado</h3>
          <ul className="stop-list">{Object.entries(stock).map(([point, portions]) => <li key={point}>{point} · {portions} porções</li>)}</ul>
        </div>
      )}
    </section>
  );
}
