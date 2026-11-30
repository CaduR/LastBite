"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { donationInput } from "@/lib/demo";
import { fetchScenario, saveScenario } from "./workspace-state";

export function OpenOperation() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function open(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const raw = form.get("code");
    const code = typeof raw === "string" ? raw.trim().toLowerCase() : "";
    const parsed = donationInput.shape.scenarioId.safeParse(code);
    if (!parsed.success || !parsed.data) {
      setError("Confira o código recebido e tente novamente.");
      return;
    }

    setError("");
    setPending(true);
    try {
      const lots = await fetchScenario(parsed.data);
      saveScenario(parsed.data, lots);
      const target = form.get("area");
      router.push(target === "transporte" ? "/transporte" : target === "recebimento" ? "/recebimento" : target === "doador" ? "/doador" : "/central");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Não foi possível abrir a operação.");
      setPending(false);
    }
  }

  return (
    <details className="operations-code disclosure" id="abrir-por-codigo">
      <summary>Abrir cenário de teste por código</summary>
      <form className="action-row" onSubmit={(event) => void open(event)} aria-busy={pending}>
        <label className="field operations-code-field">
          Código recebido
          <input name="code" required maxLength={64} autoComplete="off" aria-describedby="operation-code-error" aria-invalid={Boolean(error)} />
        </label>
        <label className="field">
          Área de trabalho
          <select name="area">
            <option value="central">Central</option>
            <option value="doador">Doador</option>
            <option value="transporte">Transporte</option>
            <option value="recebimento">Recebimento</option>
          </select>
        </label>
        <button className="btn btn-primary" disabled={pending}>{pending ? "Abrindo…" : "Abrir operação"}</button>
      </form>
      <p id="operation-code-error" className="action-status" role="status">{error}</p>
    </details>
  );
}
