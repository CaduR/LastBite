"use client";

import { type Lot, type PlannedRoute, timeFormatter } from "./workspace-state";

interface ReceiptSectionProps {
  received: Lot[];
  route?: PlannedRoute;
  delivered?: boolean;
  busy: boolean;
  onConfirm: () => void;
}

export function ReceiptSection({
  received,
  route,
  delivered,
  busy,
  onConfirm,
}: ReceiptSectionProps) {
  return (
    <section className="ui-card" style={{ maxWidth: "800px" }}>
      <h2 className="ui-card-title">Confirmação de recebimento</h2>
      <p className="ui-card-subtitle">Validação física dos lotes entregues e atualização do estoque comunitário.</p>

      {received.length > 0 && (
        <div style={{ marginBottom: "24px", padding: "16px", borderRadius: "10px", background: "var(--surface-subtle)", border: "1px solid var(--line)" }}>
          <strong style={{ display: "block", fontSize: "13px", marginBottom: "8px", color: "var(--ink)" }}>
            Total recebido acumulado na sessão:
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
          {route ? `Previsão de desembarque às ${timeFormatter.format(new Date(route.dropoffAt))}` : "Aguardando envio de rota pela Central."}
        </span>
      </div>

      <button
        className="btn btn-primary"
        disabled={!route || delivered || busy}
        onClick={onConfirm}
      >
        {delivered ? "Recebimento confirmado" : "Confirmar chegada do lote"}
      </button>
    </section>
  );
}
