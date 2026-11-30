"use client";

import { type Lot, type PlannedRoute, isExpired, timeFormatter } from "./workspace-state";
import Link from "next/link";

interface ReceiptSectionProps {
  received: Lot[];
  lots: Lot[];
  selectedId?: string;
  onSelect: (id: string) => void;
  route?: PlannedRoute;
  delivered?: boolean;
  expired: boolean;
  now: number;
  busy: boolean;
  onConfirm: () => void;
}

export function ReceiptSection({
  received,
  lots,
  selectedId,
  onSelect,
  route,
  delivered,
  expired,
  now,
  busy,
  onConfirm,
}: ReceiptSectionProps) {
  return (
    <section className="ui-card" style={{ maxWidth: "800px" }}>
      <h2 className="ui-card-title">Confirmação de recebimento</h2>
      <p className="ui-card-subtitle">Confirme a chegada de um lote fictício para atualizar o estoque do cenário.</p>
      {lots.length > 0 && (
        <label className="mb-5 grid gap-1">
          Lote para recebimento
          <select className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2" value={selectedId ?? ""} disabled={busy} onChange={(event) => onSelect(event.target.value)}>
            {lots.map((lot) => (
              <option key={lot.id} value={lot.id}>
                {lot.route?.destination} · {lot.portions} porções · {lot.delivered ? "Recebido" : isExpired(lot, now) ? "Expirado" : "Aguardando recebimento"}
              </option>
            ))}
          </select>
        </label>
      )}

      {received.length > 0 && (
        <div style={{ marginBottom: "24px", padding: "16px", borderRadius: "10px", background: "var(--surface-subtle)", border: "1px solid var(--line)" }}>
          <strong style={{ display: "block", fontSize: "13px", marginBottom: "8px", color: "var(--ink)" }}>
            Total recebido no cenário:
          </strong>
          <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13px", color: "var(--ink-secondary)" }}>
            {Object.entries(
              received.reduce<Record<string, number>>((stock, lot) => {
                if (lot.route) stock[lot.route.destination] = (stock[lot.route.destination] ?? 0) + lot.portions;
                return stock;
              }, {}),
            ).map(([point, stock]) => (
              <li key={point}>{point}: {stock} porções</li>
            ))}
          </ul>
        </div>
      )}

      <div style={{ padding: "20px", borderRadius: "12px", border: "1px solid var(--line)", background: route ? "var(--accent-light)" : "var(--surface-subtle)", marginBottom: "20px" }}>
        <strong style={{ display: "block", fontSize: "15px", color: "var(--ink)" }}>
          {route ? route.destination : "Nenhuma entrega a caminho"}
        </strong>
        <span style={{ fontSize: "13px", color: "var(--muted)" }}>
          {expired ? "A janela deste lote expirou." : route ? `Previsão de desembarque às ${timeFormatter.format(new Date(route.dropoffAt))}` : "Aguardando planejamento pela Central."}
        </span>
      </div>

      {route ? <button
        className="btn btn-primary"
        disabled={expired || delivered || busy}
        onClick={onConfirm}
      >
        {delivered ? "Recebimento confirmado" : "Confirmar chegada do lote"}
      </button> : <Link className="btn btn-secondary" href="/central">Abrir Central logística</Link>}
    </section>
  );
}
