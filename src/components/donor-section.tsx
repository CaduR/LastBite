"use client";

import { type FormEvent } from "react";
import { donors, examples, donationInput, type DonationInput } from "@/lib/demo";

interface DonorFormSectionProps {
  ready: boolean;
  busy: boolean;
  donorIndex: number;
  setDonorIndex: (val: number) => void;
  example: DonationInput["example"];
  setExample: (val: DonationInput["example"]) => void;
  description: string;
  setDescription: (val: string) => void;
  portions: number;
  setPortions: (val: number) => void;
  mode: DonationInput["delivery_mode"];
  setMode: (val: DonationInput["delivery_mode"]) => void;
  preparedAt: string;
  setPreparedAt: (val: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function DonorFormSection({
  ready,
  busy,
  donorIndex,
  setDonorIndex,
  example,
  setExample,
  description,
  setDescription,
  portions,
  setPortions,
  mode,
  setMode,
  preparedAt,
  setPreparedAt,
  onSubmit,
}: DonorFormSectionProps) {
  return (
    <section className="ui-card" style={{ maxWidth: "800px" }}>
      <h2 className="ui-card-title">Informações do excedente</h2>
      <p className="ui-card-subtitle">
        Preencha os dados fictícios para calcular a janela de entrega da simulação.
      </p>

      <form onSubmit={onSubmit} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        <fieldset
          disabled={!ready || busy}
          style={{
            border: "none",
            padding: 0,
            margin: 0,
            display: "grid",
            gap: "16px",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          }}
        >
          <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: "600" }}>
            Ponto de origem
            <select
              style={{ minHeight: "42px", padding: "8px 12px", borderRadius: "8px", border: "1px solid var(--line)", background: "var(--surface)" }}
              value={donorIndex}
              onChange={(event) => setDonorIndex(Number(event.target.value))}
            >
              {donors.map((item, index) => (
                <option key={item.name} value={index}>{item.name}</option>
              ))}
            </select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: "600" }}>
            Perfil sintético de simulação
            <select
              style={{ minHeight: "42px", padding: "8px 12px", borderRadius: "8px", border: "1px solid var(--line)", background: "var(--surface)" }}
              value={example}
              onChange={(e) => {
                const sel = donationInput.shape.example.safeParse(e.target.value);
                if (sel.success) setExample(sel.data);
              }}
            >
              {Object.entries(examples).map(([value, fixture]) => (
                <option key={value} value={value}>{fixture.label}</option>
              ))}
            </select>
          </label>

          <div style={{ gridColumn: "1 / -1", display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setExample("accepted");
                setDescription("30 marmitas lacradas com registro fictício de preparo.");
                setPortions(30);
                setPreparedAt("");
              }}
            >
              Exemplo aceito (30 refeições)
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setExample("rejected");
                setDescription("Refeição preparada sem registro de controle térmico.");
                setPortions(20);
                setPreparedAt("");
              }}
            >
              Exemplo recusado na triagem
            </button>
          </div>

          <label style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: "600" }}>
            Descrição do lote
            <input
              style={{ minHeight: "42px", padding: "8px 12px", borderRadius: "8px", border: "1px solid var(--line)", background: "var(--surface)" }}
              value={description}
              maxLength={160}
              placeholder="Ex.: 30 marmitas de arroz, feijão e legumes..."
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>

          <label className="grid gap-1 text-sm font-semibold">
            Preparo no horário local
            <input className="min-w-0 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2" type="datetime-local" value={preparedAt} onChange={(event) => setPreparedAt(event.target.value)} />
            <span className="font-normal text-[var(--muted)]">Em branco, usa o horário do cadastro.</span>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: "600" }}>
            Porções disponíveis
            <input
              type="number"
              min={1}
              max={120}
              required
              style={{ minHeight: "42px", padding: "8px 12px", borderRadius: "8px", border: "1px solid var(--line)", background: "var(--surface)" }}
              value={portions || ""}
              onChange={(e) => setPortions(Number(e.target.value))}
            />
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", fontWeight: "600" }}>
            Modalidade logística
            <select
              style={{ minHeight: "42px", padding: "8px 12px", borderRadius: "8px", border: "1px solid var(--line)", background: "var(--surface)" }}
              value={mode}
              onChange={(e) => setMode(e.target.value === "municipal_pickup" ? "municipal_pickup" : "self_delivery")}
            >
              <option value="municipal_pickup">Coleta municipal</option>
              <option value="self_delivery">Entrega pelo doador</option>
            </select>
          </label>
        </fieldset>

        <button className="btn btn-primary" style={{ alignSelf: "flex-start" }}>
          Avaliar e submeter oferta
        </button>
      </form>
    </section>
  );
}
