"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { destinations, donors, examples } from "@/lib/demo";
import { occurrenceFor, weekdays, weeklyTemplate } from "@/lib/weekly-rescue";
import { activeScenario, registerDonation, saveScenario, toLot, type Lot } from "./workspace-state";

const key = "lastbite:weekly-rescue";
function subscribe(listener: () => void) {
  window.addEventListener(key, listener);
  return () => window.removeEventListener(key, listener);
}
function readTemplate() {
  return sessionStorage.getItem(key) ?? "null";
}

export function WeeklySection({ lots, now, disabled, onBusy }: { lots: Lot[]; now: number; disabled: boolean; onBusy: (busy: boolean) => void }) {
  const raw = useSyncExternalStore(subscribe, readTemplate, () => "null");
  const template = weeklyTemplate.safeParse(JSON.parse(raw)).data;
  const [feedback, setFeedback] = useState("");
  const date = template && now > 0 ? occurrenceFor(template, now) : undefined;
  const scenario = now > 0 ? activeScenario(lots) : undefined;
  const occurrenceKey = (id: string, day: string) => `${key}:occurrence:${id}:${day}`;
  const generated = Boolean(date && scenario && sessionStorage.getItem(occurrenceKey(scenario, date)));

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parsed = weeklyTemplate.safeParse({ ...Object.fromEntries(data), portions: Number(data.get("portions")) });
    if (!parsed.success) {
      setFeedback("Revise os campos do modelo de coleta.");
      return;
    }
    sessionStorage.setItem(key, JSON.stringify(parsed.data));
    window.dispatchEvent(new Event(key));
    setFeedback("Modelo semanal salvo nesta aba.");
  }

  async function generate() {
    if (!template || disabled) return;
    const today = occurrenceFor(template, Date.now());
    if (!today) return;
    const scenarioId = activeScenario(lots) ?? crypto.randomUUID();
    const occurrence = occurrenceKey(scenarioId, today);
    if (sessionStorage.getItem(occurrence)) return;
    onBusy(true);
    setFeedback("Gerando lote e avaliando a oferta…");
    try {
      const input = {
        example: template.example,
        donorIndex: template.donorIndex,
        preferredDestination: template.preferredDestination,
        portions: template.portions,
        delivery_mode: "municipal_pickup",
        scenarioId,
        description: `Coleta semanal fictícia, janela de coleta prevista às ${template.time}.`,
      } as const;
      const result = await registerDonation(input);
      if (!result.accepted) throw new Error(result.reason);
      saveScenario(scenarioId, [toLot(input, result), ...lots]);
      sessionStorage.setItem(occurrence, "true");
      setFeedback("Lote incluído na fila da Central com uma nova janela estimada.");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Tente gerar o lote novamente.");
    } finally {
      onBusy(false);
    }
  }

  return (
    <section className="ui-card task-card" aria-labelledby="weekly-title">
      <h2 id="weekly-title" className="ui-card-title">Coleta recorrente</h2>
      <p className="ui-card-subtitle">Salve um modelo semanal fictício nesta aba. No dia escolhido, gere o lote quando o alimento estiver pronto.</p>
      <form key={raw} onSubmit={save}>
        <fieldset className="donation-fields" disabled={disabled || !now}>
          <label className="field">Dia da semana
            <select name="weekday" defaultValue={template?.weekday ?? 1}>
              {weekdays.map((day, index) => <option key={day} value={index}>{day}</option>)}
            </select>
          </label>
          <label className="field">Horário previsto da coleta
            <input name="time" type="time" defaultValue={template?.time ?? "15:00"} required />
          </label>
          <label className="field">Origem
            <select name="donorIndex" defaultValue={template?.donorIndex ?? 1}>
              {donors.map((donor, index) => <option key={donor.name} value={index}>{donor.name}</option>)}
            </select>
          </label>
          <label className="field">Destino preferencial
            <select name="preferredDestination" defaultValue={template?.preferredDestination ?? 0}>
              {destinations.map((point, index) => <option key={point.name} value={index}>{point.name}</option>)}
            </select>
          </label>
          <label className="field">Alimento
            <select name="example" defaultValue={template?.example ?? "bakery"}>
              {(["accepted", "bakery", "produce"] as const).map((example) => <option key={example} value={example}>{examples[example].label}</option>)}
            </select>
          </label>
          <label className="field">Porções
            <input name="portions" type="number" min={1} max={120} defaultValue={template?.portions ?? 30} required />
          </label>
        </fieldset>
        <div className="action-row">
          <button className="btn btn-secondary" disabled={disabled || !now}>Salvar modelo semanal</button>
          {template && <button className="btn btn-primary" type="button" disabled={!date || disabled || generated} onClick={() => void generate()}>Gerar lote de hoje</button>}
        </div>
      </form>
      {template && <p className="action-status">{generated ? "O lote de hoje já foi gerado neste cenário." : !date ? `A próxima geração ocorre em uma ${weekdays[template.weekday].toLocaleLowerCase("pt-BR")}.` : "A triagem começa uma nova janela a partir do cadastro."}</p>}
      <p className="action-status" role="status">{feedback}</p>
    </section>
  );
}
