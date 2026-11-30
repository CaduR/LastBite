import type { Metadata } from "next";
import Link from "next/link";
import { PilotWorkspace } from "@/components/pilot-workspace";

export const metadata: Metadata = {
  title: "Operação em Bauru | LastBite",
  description: "Acompanhe ofertas e recebimentos na operação piloto de Bauru. Acesso reservado a organizações convidadas.",
};

export default function PilotPage() {
  return (
    <main className="operations-entry" id="main-content" tabIndex={-1}>
      <nav className="action-row mb-5" aria-label="LastBite">
        <Link className="btn btn-secondary" href="/">LastBite</Link>
        <Link className="btn btn-secondary" href="/rede">Rede pública de ajuda</Link>
      </nav>
      <h1>Operação em Bauru</h1>
      <PilotWorkspace />
    </main>
  );
}
