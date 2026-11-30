"use client";

import Link from "next/link";
import { destinations, donors } from "@/lib/demo";
import RouteMap from "./route-map";
import { type Lot, type PlannedRoute, isExpired, timeFormatter } from "./workspace-state";

interface CentralSectionsProps {
  lots: Lot[];
  selected: string;
  setSelected: (id: string) => void;
  donation?: Lot;
  route?: PlannedRoute;
  busy: boolean;
  now: number;
  onOptimize: () => void;
  onPlanSingle: () => void;
}

export function CentralSections({
  lots,
  selected,
  setSelected,
  donation,
  route,
  busy,
  now,
  onOptimize,
  onPlanSingle,
}: CentralSectionsProps) {
  return (
    <>
      <div style={{ display: "grid", gap: "20px", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))" }}>
        <section className="ui-card" aria-labelledby="queue-title">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "16px" }}>
            <h2 id="queue-title" className="ui-card-title">Fila de distribuição</h2>
            <span style={{ fontSize: "12px", color: "var(--muted)" }}>{lots.filter((lot) => !lot.delivered && !isExpired(lot, now)).length} ativos</span>
          </div>

          {lots.length === 0 ? (
            <div style={{ padding: "32px 16px", textAlign: "center", border: "1px dashed var(--line)", borderRadius: "10px" }}>
              <p style={{ margin: "0 0 12px 0", fontSize: "14px", color: "var(--ink)" }}>Nenhuma oferta na fila.</p>
              <Link href="/doador" className="btn btn-secondary">Registrar nova doação</Link>
            </div>
          ) : (
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "8px" }}>
              {lots.map((lot, index) => (
                <li key={lot.id}>
                  <button
                    type="button"
                    aria-pressed={selected === lot.id}
                    onClick={() => setSelected(lot.id)}
                    style={{
                      width: "100%",
                      textAlign: "left",
                      padding: "12px 16px",
                      borderRadius: "8px",
                      background: selected === lot.id ? "var(--surface-subtle)" : "transparent",
                      border: `1px solid ${selected === lot.id ? "var(--line-strong)" : "transparent"}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      cursor: "pointer",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--ink)" }}>
                        {donors[lot.donorIndex ?? 0]?.name ?? "Doador sintético"}
                      </div>
                      <div style={{ fontSize: "12px", color: "var(--muted)" }}>
                        Lote {lots.length - index} · {lot.portions} porções · Validade {timeFormatter.format(new Date(lot.expiresAt))}
                      </div>
                    </div>
                    <span style={{ fontSize: "11px", fontWeight: "600", color: lot.delivered ? "var(--accent)" : lot.route ? "var(--amber-text)" : "var(--muted)" }}>
                      {lot.delivered ? "Recebido" : isExpired(lot, now) ? "Expirado" : lot.route ? "Rota planejada" : "Na fila"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="ui-card" aria-labelledby="capacity-title">
          <h2 id="capacity-title" className="ui-card-title">Capacidade dos destinos</h2>
          <p className="ui-card-subtitle">Vagas disponíveis na rede comunitária</p>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {destinations.map((point) => {
              const assigned = lots.filter((lot) => lot.route?.destination === point.name && !isExpired(lot, now)).reduce((sum, lot) => sum + lot.portions, 0);
              const remaining = Math.max(0, point.demand - assigned);
              const pct = Math.min(100, Math.round((assigned / Math.max(1, point.demand)) * 100));
              return (
                <div key={point.name}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "6px" }}>
                    <span style={{ fontWeight: "600", color: "var(--ink)" }}>{point.name}</span>
                    <span style={{ color: "var(--muted)" }}>{remaining} vagas</span>
                  </div>
                  <div style={{ height: "6px", borderRadius: "999px", background: "var(--surface-subtle)", overflow: "hidden" }}>
                    <div style={{ width: `${pct}%`, height: "100%", background: "var(--accent)" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="ui-card">
        <h2 className="ui-card-title">Mapeamento e trajeto da remessa</h2>
        <p className="ui-card-subtitle">Visualização do percurso da coleta até o destino selecionado</p>
        <RouteMap points={route?.geometry.coordinates} />

        <div style={{ marginTop: "20px", display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
          <button className="btn btn-primary" disabled={busy || !lots.some((lot) => !lot.route && !isExpired(lot, now))} onClick={onOptimize}>
            Otimizar fila por vencimento
          </button>
          <button className="btn btn-secondary" disabled={!donation || busy || Boolean(route) || isExpired(donation, now)} onClick={onPlanSingle}>
            Planejar lote selecionado
          </button>
        </div>

        {route && (
          <div style={{ marginTop: "24px", padding: "18px", borderRadius: "10px", background: "var(--surface-subtle)", border: "1px solid var(--line)" }}>
            <div style={{ fontSize: "15px", fontWeight: "700", color: "var(--ink)", marginBottom: "4px" }}>
              {(route.distance / 1000).toFixed(1)} km · {Math.ceil(route.duration / 60)} min de trajeto ({route.estimated ? "Estimativa direta" : "Trajeto OSRM"})
            </div>
            <div style={{ fontSize: "13px", color: "var(--muted)", marginBottom: "14px" }}>
              Chegada estimada às {timeFormatter.format(new Date(route.dropoffAt))} em {route.destination}.
            </div>
            <ol style={{ margin: 0, paddingLeft: "20px", fontSize: "13px", color: "var(--ink-secondary)" }}>
              {route.stops.map((stop, i) => (
                <li key={i}>{stop.action === "pickup" ? "Coleta" : "Entrega"} em {stop.name}</li>
              ))}
            </ol>
          </div>
        )}
      </section>
    </>
  );
}
