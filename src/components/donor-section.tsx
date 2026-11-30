"use client";

import Link from "next/link";
import { type registerDonation } from "./workspace-state";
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
  triage?: { result: Awaited<ReturnType<typeof registerDonation>>; lotId?: string };
  progress: string;
  message: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}


const examplePortions = { accepted: 30, rejected: 20, express: 30, bakery: 45, produce: 70 };

export function DonorFormSection({
  ready, busy, donorIndex, setDonorIndex, example, setExample, description, setDescription,
  portions, setPortions, mode, setMode, preparedAt, setPreparedAt, onSubmit, triage, progress, message,
}: DonorFormSectionProps) {
  return (
    <section className="ui-card task-card" aria-labelledby="donation-title">
      <h2 id="donation-title" className="ui-card-title">Dados do lote</h2>
      <p className="ui-card-subtitle">Escolha um exemplo fictício e ajuste os campos antes de avaliar.</p>
      <form onSubmit={onSubmit} aria-busy={Boolean(progress)}>
        <fieldset className="donation-fields" disabled={!ready || busy}>
          <label className="field field-wide">
            Preencher exemplo
            <select defaultValue="" onChange={(event) => {
              const preset = donationInput.shape.example.safeParse(event.target.value);
              if (!preset.success) return;
              const key = preset.data;
              setExample(key);
              setDescription(examples[key].label);
              setPortions(examplePortions[key]);
              setPreparedAt("");
              setDonorIndex(key === "bakery" ? 1 : key === "produce" ? 4 : 0);
              setMode("municipal_pickup");
              event.target.value = "";
            }}>
              <option value="">Escolha um exemplo</option>
              {Object.entries(examples).map(([key, fixture]) => <option key={key} value={key}>{fixture.label}</option>)}
            </select>
            <small>Exemplo em uso: {examples[example].label}. Os dados do lote são editáveis.</small>
          </label>
          <label className="field field-wide">
            Ponto de origem
            <select value={donorIndex} onChange={(event) => setDonorIndex(Number(event.target.value))}>
              {donors.map((item, index) => <option key={item.name} value={index}>{item.name}</option>)}
            </select>
          </label>
          <label className="field field-wide">
            Descrição do lote
            <input value={description} maxLength={160} placeholder="Ex.: marmitas de arroz, feijão e legumes" onChange={(event) => setDescription(event.target.value)} />
          </label>
          <label className="field">
            Porções disponíveis
            <input type="number" min={1} max={120} required value={portions || ""} onChange={(event) => setPortions(Number(event.target.value))} />
          </label>
          <label className="field">
            Preparo no horário local
            <input type="datetime-local" value={preparedAt} aria-describedby="prep-help" onChange={(event) => setPreparedAt(event.target.value)} />
            <small id="prep-help">Em branco, usa o horário do cadastro.</small>
          </label>
          <label className="field field-wide">
            Modalidade de entrega
            <select value={mode} onChange={(event) => setMode(event.target.value === "municipal_pickup" ? "municipal_pickup" : "self_delivery")}>
              <option value="municipal_pickup">Coleta municipal</option>
              <option value="self_delivery">Entrega pelo doador</option>
            </select>
          </label>
        </fieldset>
        <div className="action-row">
          <button className="btn btn-primary" disabled={!ready || busy}>Avaliar oferta</button>
          <p className="action-status" role="status">{progress || message || (triage && (triage.result.accepted ? "Oferta aceita na simulação." : "Oferta não elegível na simulação."))}</p>
        </div>
      </form>
      {triage && (
        <section className="state-panel" aria-labelledby="triage-title">
          <h3 id="triage-title">Resultado da triagem demonstrativa</h3>
          <dl className="result-details">
            <div><dt>Resultado</dt><dd>{triage.result.accepted ? "Aceita no cenário" : "Não elegível no cenário"}</dd></div>
            {triage.result.accepted && <div><dt>Janela estimada</dt><dd>{triage.result.minutes} min</dd></div>}
            <div><dt>Risco no cenário</dt><dd>{triage.result.risk}</dd></div>
            <div><dt>Motivo</dt><dd>{triage.result.reason}</dd></div>
            <div><dt>Orientação para a simulação</dt><dd>{triage.result.transport}</dd></div>
          </dl>
          <small>A triagem usa um cenário fictício e não constitui autorização sanitária.</small>
          {triage.lotId && <div><Link className="btn btn-secondary" href={`/central#lote-${triage.lotId}`}>Ver lote na Central</Link></div>}
        </section>
      )}
    </section>
  );
}
