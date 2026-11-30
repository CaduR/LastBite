"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { transportLotId } from "@/lib/transport";
import { donationInput, examples, type DonationInput } from "@/lib/demo";
import {
  type PlannedRoute,
  useLots,
  useClock,
  saveLots,
  activeScenario,
  saveScenario,
  fetchScenario,
  isExpired,
  postApi,
  registerDonation,
  toLot,
  calculateAllocations,
  subscribeToHydration,
} from "./workspace-state";
import { DonorFormSection } from "./donor-section";
import { CentralSections } from "./central-section";
import { WeeklySection } from "./weekly-section";
import { TransportSection } from "./transport-section";
import { DispatchAlerts } from "./dispatch-alerts";
import { assignmentFor, useAssignments } from "./transport-state";
import { ReceiptSection } from "./receipt-section";

function subscribeLotLink(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

const panelMetadata = {
  central: {
    title: "Central de monitoramento e rotas",
    description: "Gerencie a fila de ofertas, equilibre capacidades e otimize trajetos.",
  },
  doador: {
    title: "Registro de excedente alimentar",
    description: "Cadastre uma oferta fictícia e consulte a janela estimada e a orientação de transporte.",
  },
  transporte: { title: "Transporte", description: "Assuma rotas municipais e registre cada coleta da simulação." },
  recebimento: {
    title: "Ponto de recebimento e controle de estoque",
    description: "Acompanhe remessas a caminho e registre o descarregamento no destino comunitário.",
  },
} as const;

export default function Workspace({ panel }: { panel: "central" | "doador" | "transporte" | "recebimento" }) {
  const ready = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const [example, setExample] = useState<DonationInput["example"]>("accepted");
  const [portions, setPortions] = useState(30);
  const [mode, setMode] = useState<DonationInput["delivery_mode"]>("municipal_pickup");
  const [donorIndex, setDonorIndex] = useState(0);
  const [description, setDescription] = useState("");
  const [preparedAt, setPreparedAt] = useState("");
  const lots = useLots();
  const assignments = useAssignments();
  const now = useClock();
  const [scenarioCode, setScenarioCode] = useState("");
  const [selected, setSelected] = useState("");
  const linkedLot = useSyncExternalStore(subscribeLotLink, () => window.location.hash.replace(/^#lote-/, ""), () => "");

  const visibleLots = panel === "recebimento" ? lots.filter((lot) => lot.route) : lots;
  const pending = lots.filter((lot) => !lot.route && !isExpired(lot, now))
    .toSorted((a, b) => a.expiresAt.localeCompare(b.expiresAt));
  const donation = visibleLots.find((lot) => lot.id === (selected || linkedLot))
    ?? (panel === "central" ? pending[0] : undefined)
    ?? visibleLots.find((lot) => !lot.delivered && !isExpired(lot, now))
    ?? visibleLots[0];

  const received = lots.filter((lot) => lot.delivered);
  const receivedPortions = received.reduce((sum, lot) => sum + lot.portions, 0);
  const elapsed = received.flatMap((lot) => (lot.createdAt && lot.deliveredAt ? [(lot.deliveredAt - lot.createdAt) / 60_000] : []));
  const [progress, setProgress] = useState("");
  const [actionArea, setActionArea] = useState<"task" | "route" | "scenario">("task");
  const [triage, setTriage] = useState<{ result: Awaited<ReturnType<typeof registerDonation>>; lotId?: string }>();
  const [failures, setFailures] = useState<Record<string, string>>({});
  const resetDialog = useRef<HTMLDialogElement>(null);
  const [weeklyBusy, setWeeklyBusy] = useState(false);
  const busy = Boolean(progress) || weeklyBusy;
  const [message, setMessage] = useState("");

  async function run(label: string, action: () => Promise<void>, area: "task" | "route" | "scenario" = "task") {
    if (busy) return;
    setActionArea(area);
    setProgress(label);
    setMessage("");
    try {
      await action();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha inesperada.");
    } finally {
      setProgress("");
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTriage(undefined);
    void run("Avaliando oferta…", async () => {
      const input = {
        example,
        portions,
        delivery_mode: mode,
        donorIndex,
        scenarioId: activeScenario(lots) ?? crypto.randomUUID(),
        description: description.trim() || undefined,
        preparedAt: preparedAt ? new Date(preparedAt).toISOString() : undefined,
      };
      const result = await registerDonation(input);
      const lot = result.accepted ? toLot(input, result) : undefined;
      if (lot) saveScenario(input.scenarioId, [lot, ...lots]);
      setTriage({ result, lotId: lot?.id });
    });
  }

  function optimize() {
    void run("Planejando fila…", async () => {
      setFailures({});
      const blocked: Record<string, string> = {};
      let updated = lots;
      let planned = 0;
      for (const lot of pending) {
        if (updated.find((item) => item.id === lot.id)?.route) continue;
        try {
          const payload = { ...lot, allocated: calculateAllocations(updated, lot.id, Date.now()) };
          const companion = lot.delivery_mode === "municipal_pickup" && lot.example !== "express"
            ? updated.find((item) => item.id !== lot.id && !item.route && !isExpired(item, Date.now()) &&
                item.delivery_mode === "municipal_pickup" && examples[item.example].risk === "baixo" &&
                item.portions + lot.portions <= 120)
            : undefined;
          let paired = false;
          let plannedRoute: PlannedRoute | undefined;
          if (companion) {
            try {
              plannedRoute = await postApi<PlannedRoute>("/api/routes", { ...payload, companions: [companion] });
              paired = true;
            } catch {
              // A dupla pode não caber no destino ou na janela. Tenta o lote sozinho.
            }
          }
          plannedRoute ??= await postApi<PlannedRoute>("/api/routes", payload);
          updated = updated.map((item) => (
            item.id === lot.id || (paired && item.id === companion?.id)
              ? { ...item, route: plannedRoute }
              : item
          ));
          delete blocked[lot.id];
          if (paired && companion) delete blocked[companion.id];
          saveLots(updated);
          planned += paired ? 2 : 1;
        } catch (error) {
          blocked[lot.id] = error instanceof Error ? error.message : "Tente planejar este lote novamente.";
        }
      }
      setFailures(blocked);
      setMessage(`${planned} de ${pending.length} lotes com rota planejada.`);
    });
  }

  function planSingle() {
    if (!donation) return;
    void run("Planejando lote…", async () => {
      const planned = await postApi<PlannedRoute>("/api/routes", {
        ...donation,
        allocated: calculateAllocations(lots, donation.id, Date.now()),
      });
      saveLots(lots.map((lot) => (lot.id === donation.id ? { ...lot, route: planned } : lot)));
      setFailures((current) => ({ ...current, [donation.id]: "" }));
      setMessage("Rota planejada para o lote.");
    }, "route");
  }

  function syncScenario(code: string) {
    void run("Sincronizando cenário…", async () => {
      const parsed = donationInput.shape.scenarioId.safeParse(code.trim().toLowerCase());
      if (!parsed.success || !parsed.data) throw new Error("Informe um código de cenário válido.");
      const restored = await fetchScenario(parsed.data);
      saveScenario(parsed.data, restored);
      setSelected("");
      setTriage(undefined);
      setMessage(`Cenário sincronizado com ${restored.length} lotes.`);
    }, "scenario");
  }

  function loadExamples(area: "task" | "route" | "scenario" = "task") {
    void run("Carregando lotes de exemplo…", async () => {
      const scenarioId = crypto.randomUUID();
      const fixtures = (["express", "bakery", "produce", "bakery"] as const).map((fixture, index) => ({
        example: fixture,
        portions: [30, 45, 70, 90][index],
        delivery_mode: "municipal_pickup",
        donorIndex: index,
        scenarioId,
      } as const));
      const results = await Promise.all(fixtures.map(async (input) => {
        const result = await registerDonation(input);
        return result.accepted ? toLot(input, result) : undefined;
      }));
      const restored = results.filter((lot) => lot !== undefined);
      if (!restored.length) throw new Error("Nenhum lote de exemplo foi carregado. Tente novamente.");
      saveScenario(scenarioId, restored);
      setSelected("");
      setTriage(undefined);
      setFailures({});
      setMessage(`Cenário pronto com ${restored.length} lotes de exemplo.`);
    }, area);
  }

  const taskProgress = actionArea === "task" ? progress : "";
  const taskMessage = actionArea === "task" ? message : "";
  const sharedCode = lots.find((lot) => lot.persistedId)?.scenarioId;
  const decimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

  return (
    <main id="main-content" tabIndex={-1} className="workspace-wrapper">
      <header className="workspace-topbar">
        <div className="workspace-topbar-inner">
          <Link className="brand-wordmark brand-wordmark-light" href="/" aria-label="LastBite, início">
            <span className="brand-icon" aria-hidden="true">L</span>
            <span>lastbite</span>
          </Link>
          <nav className="workspace-nav-tabs" aria-label="Navegação de áreas">
            <Link href="/doador" aria-current={panel === "doador" ? "page" : undefined} className="workspace-tab">Doador</Link>
            <Link href="/central" aria-current={panel === "central" ? "page" : undefined} className="workspace-tab">Central</Link>
            <Link href="/transporte" aria-current={panel === "transporte" ? "page" : undefined} className="workspace-tab">Transporte</Link>
            <Link href="/recebimento" aria-current={panel === "recebimento" ? "page" : undefined} className="workspace-tab">Recebimento</Link>
          </nav>
          <a className="workspace-tab workspace-scenario-link" href="#cenario">Cenário</a>
        </div>
      </header>

      <div className="workspace-body">
        <div>
          <p className="demo-label">{lots.length ? "Cenário fictício carregado" : "Ambiente de demonstração"}</p>
          <h1 className="workspace-title">{panelMetadata[panel].title}</h1>
          <p className="workspace-desc">{panelMetadata[panel].description}</p>
        </div>

        {panel === "central" && (
          <>
            <DispatchAlerts lots={lots} now={now} onSelect={setSelected} />
            <CentralSections
              lots={lots} donation={donation} onSelect={setSelected} ready={ready} busy={busy} now={now}
              progress={taskProgress} message={taskMessage} failures={failures}
              routeFeedback={actionArea === "route" ? progress || message : ""}
              onLoad={() => loadExamples()} onOptimize={optimize} onPlanSingle={planSingle}
            />
            {lots.length > 0 && (
              <dl className="metrics-strip" aria-label="Indicadores operacionais">
                <div className="metric-box"><dt>Ofertas aguardando rota</dt><dd>{pending.length}</dd></div>
                <div className="metric-box"><dt>Entregas a caminho</dt><dd>{lots.filter((lot) => lot.route && !lot.delivered && !isExpired(lot, now) && (lot.delivery_mode === "self_delivery" || assignmentFor(assignments, lot)?.picked.includes(transportLotId(lot)))).length}</dd></div>
                <div className="metric-box"><dt>Porções recebidas</dt><dd>{receivedPortions}</dd></div>
              </dl>
            )}
            {receivedPortions > 0 && (
              <details className="ui-card disclosure">
                <summary>Impacto estimado do cenário</summary>
                <p>{decimal.format(receivedPortions * 0.45)} kg de alimentos · {decimal.format(receivedPortions * 0.45 * 2.5)} kg de CO₂e evitado na estimativa.</p>
                <small>Fatores da simulação: 0,45 kg por porção e 2,5 kg de CO₂e por kg de alimento.</small>
                {elapsed.length > 0 && <p>Tempo médio até a confirmação: {Math.round(elapsed.reduce((sum, value) => sum + value, 0) / elapsed.length)} min.</p>}
              </details>
            )}
          </>
        )}

        {panel === "doador" && (
          <DonorFormSection
            ready={ready} busy={busy} donorIndex={donorIndex} setDonorIndex={setDonorIndex}
            example={example} setExample={setExample} description={description} setDescription={setDescription}
            portions={portions} setPortions={setPortions} mode={mode} setMode={setMode}
            preparedAt={preparedAt} setPreparedAt={setPreparedAt} onSubmit={submit}
            triage={triage} progress={taskProgress} message={taskMessage}
          />
        )}

        {panel === "doador" && <WeeklySection lots={lots} now={now} disabled={busy} onBusy={setWeeklyBusy} />}

        {panel === "transporte" && <TransportSection lots={lots} now={now} />}

        {panel === "recebimento" && (
          <ReceiptSection
            received={received} lots={visibleLots} donation={donation} onSelect={setSelected}
            now={now} busy={busy} progress={taskProgress} message={taskMessage} assignments={assignments}
            onConfirm={() => {
              if (!donation?.route || donation.delivered) return;
              if (donation.delivery_mode === "municipal_pickup" && !assignmentFor(assignments, donation)?.picked.includes(transportLotId(donation))) return;
              if (isExpired(donation, Date.now())) {
                setActionArea("task");
                setMessage("A janela do lote expirou antes da confirmação.");
                return;
              }
              void run("Confirmando recebimento…", async () => {
                if (donation.persistedId) await postApi("/api/receipts", { persistedId: donation.persistedId });
                saveLots(lots.map((lot) => lot.id === donation.id ? { ...lot, delivered: true, deliveredAt: Date.now() } : lot));
                setMessage("Recebimento registrado no cenário.");
              });
            }}
          />
        )}

        <section id="cenario" tabIndex={-1} className="ui-card task-card" aria-labelledby="scenario-title">
          <h2 className="ui-card-title" id="scenario-title">Cenário da demonstração</h2>
          <p className="ui-card-subtitle">Use apenas dados fictícios. Quem tiver o código pode consultar e operar os lotes do cenário.</p>
          {sharedCode && (
            <div className="action-row">
              <code className="break-all">{sharedCode}</code>
              <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => void run("Copiando código…", async () => {
                await navigator.clipboard.writeText(sharedCode);
                setMessage("Código copiado.");
              }, "scenario")}>Copiar código</button>
              <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => syncScenario(sharedCode)}>Sincronizar cenário</button>
            </div>
          )}
          <form className="scenario-form" onSubmit={(event) => {
            event.preventDefault();
            syncScenario(scenarioCode);
          }}>
            <label className="field">
              Código de outro cenário
              <input value={scenarioCode} onChange={(event) => setScenarioCode(event.target.value)} maxLength={64} required aria-describedby="scenario-feedback" />
            </label>
            <button className="btn btn-secondary" disabled={!ready || busy}>Abrir cenário</button>
          </form>
          <button className="btn btn-secondary" disabled={!ready || busy} onClick={() => {
            if (lots.length) resetDialog.current?.showModal();
            else loadExamples("scenario");
          }}>{lots.length ? "Iniciar novo cenário" : "Carregar lotes de exemplo"}</button>
          <dialog ref={resetDialog} className="reset-dialog" aria-labelledby="reset-title" aria-describedby="reset-description">
            <h3 id="reset-title" className="ui-card-title">Iniciar novo cenário?</h3>
            <p id="reset-description">Esta aba passará a mostrar novos lotes fictícios. Guarde o código atual se quiser reabrir um cenário compartilhado.</p>
            <form method="dialog" className="action-row">
              <button className="btn btn-secondary" autoFocus>Cancelar</button>
              <button className="btn btn-primary" type="button" disabled={busy} onClick={() => {
                resetDialog.current?.close();
                loadExamples("scenario");
              }}>Carregar novo cenário</button>
            </form>
          </dialog>
          <p className="action-status" id="scenario-feedback" role="status">{actionArea === "scenario" && (progress || message)}</p>
        </section>
      </div>
    </main>
  );
}
