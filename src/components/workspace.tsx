"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { type DonationInput } from "@/lib/demo";
import {
  type PlannedRoute,
  useLots,
  saveLots,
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
    description: "Gerencie a fila de ofertas em tempo real, equilibre capacidades e otimize trajetos.",
  },
  doador: {
    title: "Registro de excedente alimentar",
    description: "Cadastre novas ofertas e obtenha validação imediata de tempo de segurança e transporte.",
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
  const [selected, setSelected] = useState("");
  const visibleLots = panel === "recebimento" ? lots.filter((lot) => lot.route) : lots;
  const donation = visibleLots.find((lot) => lot.id === selected) ?? visibleLots[0];
  const route = donation?.route;
  const delivered = donation?.delivered;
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
        scenarioId: lots[0]?.scenarioId ?? crypto.randomUUID(),
        description: description.trim() || undefined,
        preparedAt: preparedAt ? new Date(preparedAt).toISOString() : undefined,
      };
      const result = await registerDonation(input);
      if (result.accepted) {
        saveLots([toLot(input, result), ...lots]);
      }
      setMessage(`${result.accepted ? `Oferta aceita: janela de ${result.minutes} min.` : "Oferta não elegível."} ${result.reason}`);
    });
  }

  function optimize() {
    void run(async () => {
      const pending = lots.filter((lot) => !lot.route).sort((a, b) => a.expiresAt.localeCompare(b.expiresAt));
      let updated = lots;
      let planned = 0;
      for (const lot of pending) {
        if (updated.find((item) => item.id === lot.id)?.route) continue;
        try {
          const payload = { ...lot, allocated: calculateAllocations(updated, lot.id) };
          const plannedRoute = await postApi<PlannedRoute>("/api/routes", payload);
          updated = updated.map((item) => (item.id === lot.id ? { ...item, route: plannedRoute } : item));
          saveLots(updated);
          planned++;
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
        allocated: calculateAllocations(lots, donation.id),
      });
      saveLots(lots.map((lot) => (lot.id === donation.id ? { ...lot, route: planned } : lot)));
      setMessage("Rota planejada para o lote.");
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
            <span className="metric-box-val">{lots.filter((lot) => !lot.route).length}</span>
            <span className="metric-box-label">Ofertas aguardando rota</span>
          </div>
          <div className="metric-box">
            <span className="metric-box-val">{lots.filter((lot) => lot.route && !lot.delivered).length}</span>
            <span className="metric-box-label">Entregas em trânsito</span>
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

        {message && (
          <div role="status" style={{ padding: "12px 18px", borderRadius: "10px", background: "var(--surface)", border: "1px solid var(--line)", fontSize: "13px", color: "var(--ink)" }}>
            {busy ? "Processando…" : message}
          </div>
        )}

        {panel === "central" && (
          <CentralSections
            lots={lots}
            selected={selected}
            setSelected={setSelected}
            donation={donation}
            route={route}
            busy={busy}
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
            setPreparedAt={setPreparedAt}
            onSubmit={submit}
          />
        )}

        {panel === "recebimento" && (
          <ReceiptSection
            received={received}
            route={route}
            delivered={delivered}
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

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px", paddingTop: "16px", borderTop: "1px solid var(--line)" }}>
          <span style={{ fontSize: "12px", color: "var(--muted)" }}>
            Dados salvos na sessão do navegador para fins de teste.
          </span>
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
                saveLots(restored);
                setSelected("");
                setMessage(`Cenário pronto com ${restored.length} lotes de exemplo.`);
              });
            }}
          >
            {lots.length ? "Reiniciar dados de teste" : "Carregar cenário completo"}
          </button>
        </div>
      </div>
    </main>
  );
}
