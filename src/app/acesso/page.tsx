import type { Metadata } from "next";
import Link from "next/link";
import { OpenOperation } from "@/components/open-operation";

export const metadata: Metadata = {
  title: "Área de parceiros | LastBite",
  description: "Acesse a operação piloto em Bauru ou consulte ferramentas de teste com dados fictícios.",
};

const tasks = [
  {
    role: "Doador",
    action: "Registrar excedente",
    detail: "Informe o alimento, as porções e o horário de preparo para encaminhar a oferta.",
    href: "/doador",
  },
  {
    role: "Transporte",
    action: "Consultar coletas",
    detail: "Veja as rotas disponíveis, assuma uma e registre a retirada de cada lote.",
    href: "/transporte",
  },
  {
    role: "Recebimento",
    action: "Confirmar entregas",
    detail: "Identifique o lote que chegou e registre as porções recebidas no ponto de distribuição.",
    href: "/recebimento",
  },
];

export default function AccessPage() {
  return (
    <div className="landing-shell">
      <header className="site-header">
        <div className="header-container">
          <Link className="brand-wordmark" href="/" aria-label="LastBite, início">
            <span className="brand-icon" aria-hidden="true">L</span>
            <span>lastbite</span>
          </Link>
        </div>
      </header>

      <main className="operations-entry" id="main-content" tabIndex={-1}>
        <h1>Área de trabalho</h1>
        <section className="operations-primary" aria-labelledby="dispatch-entry">
          <div>
            <h2 id="dispatch-entry">Operação de doações em Bauru</h2>
            <p>Registre excedentes, combine a entrega com um receptor parceiro e acompanhe o recebimento.</p>
          </div>
          <Link href="/operacao" className="btn">Entrar na operação <span aria-hidden="true">→</span></Link>
        </section>

        <Link className="btn btn-secondary mt-4" href="/rede">Ver rede pública de ajuda</Link>
        <section className="operations-flow" aria-labelledby="operations-flow-title">
          <h2 id="operations-flow-title">Como a operação funciona</h2>
          <ol>
            <li><strong>Convite da Central</strong><span>Cada restaurante, receptor e equipe recebe sua própria chave de acesso.</span></li>
            <li><strong>Oferta e aceite</strong><span>O restaurante escolhe o receptor. A organização confirma ou recusa a oferta.</span></li>
            <li><strong>Entrega confirmada</strong><span>Restaurante ou equipe entrega o alimento; o receptor registra o recebimento.</span></li>
          </ol>
        </section>
        <details className="disclosure operations-code">
          <summary>Ferramentas de teste · dados fictícios</summary>
          <nav aria-label="Tarefas do cenário de teste">
            <ul className="operations-tasks">
              {tasks.map((task) => (
                <li key={task.href}>
                  <Link className="operations-task" href={task.href}>
                    <span className="operations-role">{task.role}</span>
                    <strong>{task.action} <span aria-hidden="true">↗</span></strong>
                    <span>{task.detail}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <OpenOperation />
          <p className="operations-note">Use apenas dados fictícios nas ferramentas de teste.</p>
        </details>
      </main>
    </div>
  );
}
