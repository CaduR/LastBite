"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { donationInput, examples, type DonationInput } from "@/lib/demo";
import {
  type PlannedRoute,
  useLots,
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
import { ReceiptSection } from "./receipt-section";

const panelMetadata = {
  central: {
    title: "Central de monitoramento e rotas",
    description: "Gerencie a fila de ofertas, equilibre capacidades e otimize trajetos.",
  },
  doador: {
    title: "Registro de excedente alimentar",
    description: "Cadastre uma oferta fictícia e consulte a janela estimada e a orientação de transporte.",
  },
  recebimento: {
    title: "Ponto de recebimento e controle de estoque",
    description: "Acompanhe remessas a caminho e registre o descarregamento no destino comunitário.",
  },
} as const;

export default function Workspace({ panel }: { panel: "central" | "doador" | "recebimento" }) {
  const ready = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  const [example, setExample] = useState<DonationInput["example"]>("accepted");
  const [portions, setPortions] = useState(30);
  const [mode, setMode] = useState<DonationInput["delivery_mode"]>("municipal_pickup");
  const [donorIndex, setDonorIndex] = useState(0);
  const [description, setDescription] = useState("");
  const [preparedAt, setPreparedAt] = useState("");
  const lots = useLots();
  const [now, setNow] = useState(0);
  const [scenarioCode, setScenarioCode] = useState("");
  useEffect(() => {
    const update = () => setNow(Date.now());
    const initial = window.setTimeout(update, 0);
    const timer = window.setInterval(update, 15_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, []);
  const [selected, setSelected] = useState("");
  const visibleLots = panel === "recebimento" ? lots.filter((lot) => lot.route) : lots;
  const pending = lots.filter((lot) => !lot.route && !isExpired(lot, now));
  const donation = visibleLots.find((lot) => lot.id === selected)
    ?? visibleLots.find((lot) => !lot.delivered && !isExpired(lot, now))
    ?? visibleLots[0];
  const route = donation?.route;
  const delivered = donation?.delivered;
  const expired = donation ? isExpired(donation, now) : false;
  const received = lots.filter((lot) => lot.delivered);
  const receivedPortions = received.reduce((sum, lot) => sum + lot.portions, 0);
  const elapsed = received.flatMap((lot) => (lot.createdAt && lot.deliveredAt ? [(lot.deliveredAt - lot.createdAt) / 60_000] : []));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha inesperada.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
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
      if (result.accepted) {
        saveScenario(input.scenarioId, [toLot(input, result), ...lots]);
      }
      setMessage(`${result.accepted ? `Oferta aceita na simulação. Janela de ${result.minutes} min.` : "Oferta não elegível na simulação."} ${result.reason} ${result.transport}`);
    });
  }

  function optimize() {
    void run(async () => {
      const ordered = [...pending].sort((a, b) => a.expiresAt.localeCompare(b.expiresAt));
      let updated = lots;
      let planned = 0;
      for (const lot of ordered) {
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
          saveLots(updated);
          planned += paired ? 2 : 1;
        } catch {
          // Mantém pendente
        }
      }
      setMessage(`${planned} de ${pending.length} lotes roteirizados com sucesso.`);
    });
  }

  function planSingle() {
    if (!donation) return;
    void run(async () => {
      const planned = await postApi<PlannedRoute>("/api/routes", {
        ...donation,
        allocated: calculateAllocations(lots, donation.id, Date.now()),
      });
      saveLots(lots.map((lot) => (lot.id === donation.id ? { ...lot, route: planned } : lot)));
      setMessage("Rota planejada para o lote.");
    });
  }

  function syncScenario(code: string) {
    void run(async () => {
      const parsed = donationInput.shape.scenarioId.safeParse(code.trim().toLowerCase());
      if (!parsed.success || !parsed.data) throw new Error("Informe um código de cenário válido.");
      const restored = await fetchScenario(parsed.data);
      saveScenario(parsed.data, restored);
      setMessage(`Cenário sincronizado com ${restored.length} lotes.`);
    });
  }

  return (
    <main id="main-content" tabIndex={-1} className="workspace-wrapper">
      <header className="workspace-topbar">
        <div className="workspace-topbar-inner">
          <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
            <Link className="brand-wordmark brand-wordmark-light" href="/" aria-label="LastBite, início">
              <span className="brand-icon">L</span>
              <span>lastbite</span>
            </Link>
            <nav className="workspace-nav-tabs" aria-label="Navegação de áreas">
              <Link href="/central" aria-current={panel === "central" ? "page" : undefined} className="workspace-tab">
                Central logística
              </Link>
              <Link href="/doador" aria-current={panel === "doador" ? "page" : undefined} className="workspace-tab">
                Empresa doadora
              </Link>
              <Link href="/recebimento" aria-current={panel === "recebimento" ? "page" : undefined} className="workspace-tab">
                Ponto de recebimento
              </Link>
            </nav>
          </div>
          <span className="workspace-badge-sim">Cenário sintético ativo</span>
        </div>
      </header>

      <div className="workspace-body">
        <section className="workspace-header-row">
          <div>
            <h1 className="workspace-title">{panelMetadata[panel].title}</h1>
            <p className="workspace-desc">{panelMetadata[panel].description}</p>
          </div>
        </section>

        <section className="metrics-strip" aria-label="Indicadores operacionais">
          <div className="metric-box">
            <span className="metric-box-val">{pending.length}</span>
            <span className="metric-box-label">Ofertas aguardando rota</span>
          </div>
          <div className="metric-box">
            <span className="metric-box-val">{lots.filter((lot) => lot.route && !lot.delivered && !isExpired(lot, now)).length}</span>
            <span className="metric-box-label">Entregas aguardando recebimento</span>
          </div>
          <div className="metric-box">
            <span className="metric-box-val">{receivedPortions}</span>
            <span className="metric-box-label">Porções recebidas</span>
          </div>
        </section>

        {panel === "central" && (
          <p style={{ margin: "0", fontSize: "13px", color: "var(--muted)" }}>
            Balanço estimado: {(receivedPortions * 0.45).toFixed(1)} kg de alimentos resgatados e {(receivedPortions * 0.45 * 2.5).toFixed(1)} kg de CO₂e prevenidos.
            {elapsed.length > 0 && ` Tempo médio de atendimento: ${Math.round(elapsed.reduce((sum, value) => sum + value, 0) / elapsed.length)} minutos.`}
          </p>
        )}

        {(message || busy) && (
          <div role="status" style={{ padding: "12px 18px", borderRadius: "10px", background: "var(--surface)", border: "1px solid var(--line)", fontSize: "13px", color: "var(--ink)" }}>
            {busy ? "Processando…" : message}
          </div>
        )}

        {panel === "central" && (
          <CentralSections
            lots={lots}
            selected={donation?.id ?? ""}
            setSelected={setSelected}
            donation={donation}
            route={route}
            busy={busy}
            now={now}
            onOptimize={optimize}
            onPlanSingle={planSingle}
          />
        )}

        {panel === "doador" && (
          <DonorFormSection
            ready={ready}
            busy={busy}
            donorIndex={donorIndex}
            setDonorIndex={setDonorIndex}
            example={example}
            setExample={setExample}
            description={description}
            setDescription={setDescription}
            portions={portions}
            setPortions={setPortions}
            mode={mode}
            setMode={setMode}
            preparedAt={preparedAt}
            setPreparedAt={setPreparedAt}
            onSubmit={submit}
          />
        )}

        {panel === "recebimento" && (
          <ReceiptSection
            received={received}
            lots={visibleLots}
            selectedId={donation?.id}
            onSelect={setSelected}
            route={route}
            delivered={delivered}
            expired={expired}
            now={now}
            busy={busy}
            onConfirm={() => {
              if (!route || !donation) return;
              if (Date.now() > Date.parse(donation.expiresAt)) {
                setMessage("A janela do lote expirou antes da entrega.");
                return;
              }
              void run(async () => {
                if (donation.persistedId) await postApi("/api/receipts", { persistedId: donation.persistedId });
                saveLots(lots.map((lot) => (lot.id === donation.id ? { ...lot, delivered: true, deliveredAt: Date.now() } : lot)));
                setMessage("Recebimento confirmado e registrado.");
              });
            }}
          />
        )}

        <section className="ui-card" aria-labelledby="scenario-title">
          <h2 className="ui-card-title" id="scenario-title">Cenário da demonstração</h2>
          <p className="ui-card-subtitle">Para colaborar, use o mesmo código em outro navegador. Qualquer pessoa com o código pode consultar e operar os lotes fictícios. Use apenas dados sintéticos.</p>
          {lots.some((lot) => lot.persistedId) && (
            <p>Código atual: <code className="break-all">{lots[0]?.scenarioId}</code></p>
          )}
          <form className="my-4 flex flex-wrap items-end gap-3" onSubmit={(event) => {
            event.preventDefault();
            syncScenario(scenarioCode);
          }}>
            <label className="grid min-w-0 gap-1">
              Código de outro cenário
              <input className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2" value={scenarioCode} onChange={(event) => setScenarioCode(event.target.value)} maxLength={64} required />
            </label>
            <button className="btn btn-secondary" disabled={!ready || busy}>Abrir cenário</button>
            {lots.some((lot) => lot.persistedId) && (
              <button type="button" className="btn btn-secondary" disabled={!ready || busy} onClick={() => {
                const scenario = activeScenario(lots);
                if (scenario) syncScenario(scenario);
              }}>Atualizar do banco</button>
            )}
          </form>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!ready || busy}
            onClick={() => {
              if (lots.length > 0 && !window.confirm("Reiniciar os dados e carregar o cenário padrão?")) return;
              void run(async () => {
                const scenarioId = crypto.randomUUID();
                const fixtures = (["express", "bakery", "produce", "bakery"] as const).map((fixture, index) => ({
                  example: fixture,
                  portions: [30, 45, 70, 90][index],
                  delivery_mode: "municipal_pickup",
                  donorIndex: index,
                  scenarioId,
                } as const));
                const restored = (
                  await Promise.all(
                    fixtures.map(async (input) => {
                      const result = await registerDonation(input);
                      return result.accepted ? toLot(input, result) : undefined;
                    }),
                  )
                ).filter((lot) => lot !== undefined);
                saveScenario(scenarioId, restored);
                setSelected("");
                setMessage(`Cenário pronto com ${restored.length} lotes de exemplo.`);
              });
            }}
          >
            {lots.length ? "Iniciar novo cenário nesta aba" : "Carregar cenário completo"}
          </button>
        </section>
      </div>
    </main>
  );
}
