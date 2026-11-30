"use client";

import { useState, type FormEvent } from "react";
import { useClock } from "./workspace-state";
import { actionNames, allowedPilotActions, roleNames, stateNames, type PilotActor, type PilotEvent, type PilotOffer } from "@/lib/pilot";

type Snapshot = { actor: PilotActor; participants: (PilotActor & { active: boolean })[]; offers: PilotOffer[]; events: PilotEvent[] };
const date = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
const asUtc = (value: FormDataEntryValue | null) => new Date(`${value}:00-03:00`).toISOString();

async function call(token: string, command?: unknown) {
  const response = await fetch("/api/pilot", {
    method: command ? "POST" : "GET",
    headers: { Authorization: `Bearer ${token}`, ...(command ? { "Content-Type": "application/json" } : {}) },
    body: command ? JSON.stringify(command) : undefined,
    cache: "no-store",
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "A operação está indisponível.");
  return data;
}

export function PilotWorkspace() {
  const now = useClock();
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [invite, setInvite] = useState<{ token: string; name: string }>();

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      await action();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>, action: (form: FormData) => Promise<void>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void run(() => action(form));
  }

  async function refresh(key = token) {
    setSnapshot(await call(key));
  }

  async function change(command: unknown, message: string) {
    await call(token, command);
    setNotice(message);
    await refresh();
  }

  if (!snapshot) return (
    <section className="ui-card task-card">
      <h2 className="ui-card-title">Entrar na operação</h2>
      <p className="ui-card-subtitle">Use a chave de acesso que sua organização recebeu da Central.</p>
      <form className="action-row pilot-sign-in" onSubmit={(event) => submit(event, async (form) => {
        const key = String(form.get("token")).trim();
        await refresh(key);
        setToken(key);
      })}>
        <label className="field operations-code-field">Chave de acesso<input type="password" name="token" required maxLength={128} autoComplete="off" spellCheck={false} /></label>
        <button className="btn btn-primary" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
      </form>
      <p className="action-status" role="status">{notice}</p>
    </section>
  );

  const { actor, participants, offers, events } = snapshot;
  const accounts = new Map(participants.map((account) => [account.id, account]));
  const receivers = participants.filter((account) => account.role === "receiver" && account.active);

  return (
    <div className="grid gap-4" aria-busy={busy}>
      <section className="ui-card">
        <h2 className="ui-card-title">{actor.name} · {roleNames[actor.role]}</h2>
        <div className="action-row">
          <button className="btn btn-secondary" disabled={busy} onClick={() => void run(async () => { await refresh(); setNotice("Operação atualizada."); })}>Atualizar operação</button>
          <button className="btn btn-secondary" disabled={busy} onClick={() => { setToken(""); setSnapshot(undefined); setInvite(undefined); setNotice(""); }}>Sair</button>
        </div>
        <p className="action-status" role="status">{notice}</p>
      </section>

      {actor.role === "operator" && (
        <section className="ui-card">
          <h2 className="ui-card-title">Parceiros da operação</h2>
          <form onSubmit={(event) => submit(event, async (form) => {
            const result = await call(token, { type: "invite", participant: Object.fromEntries(form) });
            setInvite({ token: result.token, name: result.participant.name });
            await refresh();
          })}>
            <fieldset className="donation-fields" disabled={busy}>
              <label className="field">Organização<input name="name" required minLength={2} maxLength={100} /></label>
              <label className="field">Endereço operacional em Bauru<input name="address" required minLength={5} maxLength={200} /></label>
              <label className="field">Função<select name="role"><option value="restaurant">Restaurante</option><option value="receiver">Receptor</option><option value="carrier">Transporte</option></select></label>
            </fieldset>
            <button className="btn btn-primary" disabled={busy}>Gerar chave de acesso</button>
          </form>
          {invite && (
            <div className="state-panel">
              <strong>Chave de acesso de {invite.name}</strong>
              <code className="break-all">{invite.token}</code>
              <p>Envie a chave em privado à organização. Ela aparece uma vez.</p>
              <button className="btn btn-secondary" onClick={() => void run(async () => { await navigator.clipboard.writeText(invite.token); setNotice("Chave copiada."); })}>Copiar chave</button>
            </div>
          )}
          <ul className="lot-list">{participants.map((account) => (
            <li key={account.id} className="action-row">
              <span>{account.name} · {roleNames[account.role]} · {account.active ? "Ativa" : "Revogada"}</span>
              {account.active && <button className="btn btn-secondary" disabled={busy} onClick={() => void run(() => change({ type: "revoke", id: account.id }, "Chave revogada."))}>Revogar chave de {account.name}</button>}
            </li>
          ))}</ul>
        </section>
      )}

      {actor.role === "restaurant" && (
        <section className="ui-card">
          <h2 className="ui-card-title">Oferecer excedente</h2>
          {!receivers.length ? <p>A Central ainda precisa cadastrar um receptor parceiro.</p> : (
            <form onSubmit={(event) => submit(event, async (form) => {
              await change({ type: "offer", offer: {
                ...Object.fromEntries(form), portions: Number(form.get("portions")),
                availableAt: asUtc(form.get("availableAt")), until: asUtc(form.get("until")),
              } }, "Oferta enviada ao receptor.");
            })}>
              <fieldset className="donation-fields" disabled={busy}>
                <label className="field">Alimento e conservação<input name="food" required minLength={2} maxLength={180} /></label>
                <label className="field">Porções<input name="portions" type="number" min={1} max={1000} required /></label>
                <label className="field">Receptor parceiro<select name="receiverId">{receivers.map((receiver) => <option key={receiver.id} value={receiver.id}>{receiver.name}</option>)}</select></label>
                <label className="field">Transporte<select name="mode"><option value="self_delivery">Entrego no receptor</option><option value="municipal_pickup">Solicito coleta</option></select></label>
                <label className="field">Disponível a partir de (Brasília)<input name="availableAt" type="datetime-local" required /></label>
                <label className="field">Limite de entrega (Brasília)<input name="until" type="datetime-local" required /></label>
              </fieldset>
              <button className="btn btn-primary" disabled={busy}>Enviar oferta</button>
            </form>
          )}
        </section>
      )}

      <section className="ui-card">
        <h2 className="ui-card-title">Ofertas e entregas</h2>
        {!offers.length && <p>Nenhuma oferta disponível para esta conta.</p>}
        {offers.map((offer) => {
          const allowed = allowedPilotActions(offer, actor, now);
          const restaurant = accounts.get(offer.restaurantId);
          const receiver = accounts.get(offer.receiverId);
          return (
            <article className="state-panel" key={offer.id}>
              <h3>{offer.food} · {offer.portions} porções</h3>
              <p><span className="status-chip">{stateNames[offer.state]}</span> · {offer.mode === "self_delivery" ? "Entrega pelo restaurante" : "Coleta por equipe"}</p>
              <p>Origem: {restaurant?.name} · {restaurant?.address}</p>
              <p>Destino: {receiver?.name} · {receiver?.address}</p>
              {offer.carrierId && <p>Equipe: {accounts.get(offer.carrierId)?.name}</p>}
              <p>Disponível {date.format(new Date(offer.availableAt))} · Limite {date.format(new Date(offer.until))}</p>
              {now > Date.parse(offer.until) && !["received", "cancelled", "declined"].includes(offer.state) && <p>Janela encerrada.</p>}
              {allowed.includes("accept") && <p>Confirme as condições de recebimento com o restaurante antes de aceitar.</p>}
              <div className="action-row">{allowed.map((action) => (
                <button className={action === "decline" || action === "cancel" ? "btn btn-secondary" : "btn btn-primary"} key={action} disabled={busy}
                  onClick={() => void run(() => change({ type: "transition", id: offer.id, action }, "Movimentação registrada."))}>{actionNames[action]}</button>
              ))}</div>
              <details className="disclosure"><summary>Histórico</summary>
                <ol className="stop-list">{events.filter((event) => event.offerId === offer.id).map((event, index) => (
                  <li key={index}>{date.format(new Date(event.at))} · {stateNames[event.state]} · {event.actorName}</li>
                ))}</ol>
              </details>
            </article>
          );
        })}
      </section>
    </div>
  );
}
