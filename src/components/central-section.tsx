"use client";

import Link from "next/link";
import { destinations } from "@/lib/demo";
import { delayedArrival, transportLotId, transportStatus } from "@/lib/transport";
import { assignmentFor, useAssignments } from "./transport-state";
import RouteMap from "./route-map";
import { type Lot, isExpired, lotLabel, lotOrigin, minutesLeft, timeFormatter } from "./workspace-state";

interface CentralSectionsProps {
  lots: Lot[];
  donation?: Lot;
  onSelect: (id: string) => void;
  busy: boolean;
  ready: boolean;
  now: number;
  progress: string;
  message: string;
  routeFeedback: string;
  failures: Record<string, string>;
  onLoad: () => void;
  onOptimize: () => void;
  onPlanSingle: () => void;
}

const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

export function CentralSections({
  lots, donation, onSelect, busy, ready, now, progress, message, routeFeedback, failures, onLoad, onOptimize, onPlanSingle,
}: CentralSectionsProps) {
  const pending = lots.filter((lot) => !lot.route && !isExpired(lot, now))
    .toSorted((a, b) => a.expiresAt.localeCompare(b.expiresAt));
  const history = lots.filter((lot) => lot.route || isExpired(lot, now));
  const route = donation?.route;
  const assignments = useAssignments();
  const assignment = donation && assignmentFor(assignments, donation);
  const arrival = donation && delayedArrival(donation, now, assignment);

  function renderLots(items: Lot[]) {
    return (
      <ul className="lot-list">
        {items.map((lot) => (
          <li key={lot.id}>
            <button type="button" id={`lote-${lot.id}`} className="lot-row" aria-pressed={donation?.id === lot.id} onClick={() => onSelect(lot.id)}>
              <span>
                <strong>{lotOrigin(lot)}</strong>
                <small>{lotLabel(lot)} · {lot.portions} porções</small>
                <small>{lot.delivery_mode === "municipal_pickup" ? "Coleta municipal" : "Entrega pelo doador"}</small>
                {failures[lot.id] && <small className="error-text">{failures[lot.id]}</small>}
              </span>
              <span className="lot-timing">
                <span className="status-chip">{transportStatus(lot, now, assignmentFor(assignments, lot))}</span>
                {!lot.delivered && <small>Limite às {timeFormatter.format(new Date(lot.expiresAt))}</small>}
                {now > 0 && !lot.delivered && !isExpired(lot, now) && <strong>{Math.max(0, minutesLeft(lot.expiresAt, now))} min restantes</strong>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="dispatch-layout">
      <section className="ui-card" aria-labelledby="queue-title">
        <h2 id="queue-title" className="ui-card-title">Fila de distribuição</h2>
        <p className="ui-card-subtitle">Lotes aguardando rota, do prazo mais curto ao mais longo.</p>
        {lots.length === 0 ? (
          <div className="state-panel">
            <strong>Nenhum lote no cenário</strong>
            <p>Carregue quatro lotes fictícios para testar a distribuição.</p>
            <div className="action-row">
              <button className="btn btn-primary" disabled={!ready || busy} onClick={onLoad}>Carregar lotes de exemplo</button>
              <Link href="/doador" className="btn btn-secondary">Registrar oferta</Link>
            </div>
          </div>
        ) : (
          <>
            <button className="btn btn-primary" disabled={busy || pending.length === 0} onClick={onOptimize}>Planejar fila por prazo</button>
            {pending.length ? renderLots(pending) : <p className="ui-card-subtitle mt-4">Nenhum lote aguardando rota.</p>}
            {history.length > 0 && (
              <details className="disclosure" open={pending.length === 0 || Boolean(donation && history.includes(donation)) || undefined}>
                <summary>Outros lotes ({history.length})</summary>
                {renderLots(history)}
              </details>
            )}
          </>
        )}
        <p className="action-status" role="status">{progress || message}</p>
      </section>

      <section className="ui-card" aria-labelledby="route-title">
        <h2 id="route-title" className="ui-card-title">Rota e paradas</h2>
        {donation ? (
          <>
            <p className="ui-card-subtitle">{lotLabel(donation)} · {lotOrigin(donation)} · {donation.portions} porções</p>
            {route ? (
              <div className="state-panel route-summary">
                <strong>{route.destination}</strong>
                {donation.delivery_mode === "municipal_pickup" && <p>{transportStatus(donation, now, assignment)}{assignment?.carrier && ` · ${assignment.carrier}`}</p>}
                <p>Chegada estimada do lote às {timeFormatter.format(new Date(arrival ?? route.dropoffAt))} · Limite às {timeFormatter.format(new Date(donation.expiresAt))}</p>
                <p>{(arrival ?? 0) > Date.parse(donation.expiresAt) ? <strong>Previsão após o prazo</strong> : <><strong>{Math.max(0, minutesLeft(donation.expiresAt, arrival ?? Date.parse(route.dropoffAt)))} min</strong> de folga estimada</>} · {decimal.format(route.distance / 1000)} km · {Math.ceil(route.duration / 60)} min de trajeto</p>
                <small>{route.estimated ? "Estimativa local" : "Trajeto por ruas · OSRM"}</small>
                <ol className="stop-list">
                  {route.stops.map((stop, index) => {
                    const ids = stop.lotIds ?? (stop.lotId ? [stop.lotId] : []);
                    const related = lots.filter((lot) => ids.includes(lot.persistedId ?? lot.id));
                    return (
                      <li key={`${stop.action}-${index}`}>
                        {stop.action === "pickup" ? "Coleta" : "Entrega"} em {stop.name}
                        {related.length > 0 && ` · ${related.map(lotLabel).join(", ")}`}
                      </li>
                    );
                  })}
                </ol>
                {!donation.delivered && !isExpired(donation, now) && (
                  donation.delivery_mode === "municipal_pickup" && !assignment?.picked.includes(transportLotId(donation))
                    ? <Link className="btn btn-secondary" href="/transporte">Abrir transporte</Link>
                    : <Link className="btn btn-secondary" href={`/recebimento#lote-${donation.id}`}>Ver recebimento deste lote</Link>
                )}
              </div>
            ) : (
              <div className="action-row">
                <button className="btn btn-secondary" disabled={busy || isExpired(donation, now)} onClick={onPlanSingle}>Planejar este lote</button>
                <small>Limite às {timeFormatter.format(new Date(donation.expiresAt))}</small>
              </div>
            )}
          </>
        ) : <p className="ui-card-subtitle">Selecione um lote para consultar o destino e as paradas.</p>}
        <p className="action-status" role="status">{routeFeedback}</p>
        <RouteMap points={route?.geometry.coordinates} />
      </section>

      <section className="ui-card" aria-labelledby="capacity-title">
        <h2 id="capacity-title" className="ui-card-title">Capacidade dos destinos</h2>
        <ul className="capacity-list">
          {destinations.map((point) => {
            const assigned = lots.filter((lot) => lot.route?.destination === point.name && !isExpired(lot, now)).reduce((sum, lot) => sum + lot.portions, 0);
            return (
              <li key={point.name}>
                <strong>{point.name}</strong>
                <span>{assigned} de {point.demand} porções alocadas · {Math.max(0, point.demand - assigned)} livres</span>
                <meter aria-label={`Porções alocadas em ${point.name}`} max={point.demand} value={Math.min(point.demand, assigned)} />
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
