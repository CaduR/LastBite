import Link from "next/link";

const roles = [
  {
    title: "Central logística",
    detail: "Acompanhe a fila consolidada, carregue lotes de exemplo e planeje rotas.",
    href: "/central",
  },
  {
    title: "Empresa doadora",
    detail: "Cadastre lotes excedentes e receba o resultado da triagem de elegibilidade.",
    href: "/doador",
  },
  {
    title: "Equipe de transporte",
    detail: "Assuma uma rota municipal e registre as coletas da simulação.",
    href: "/transporte",
  },
  {
    title: "Ponto de recebimento",
    detail: "Confira entregas agendadas e registre a chegada no destino final.",
    href: "/recebimento",
  },
];

export default function AccessPage() {
  return (
    <main className="landing-shell" id="main-content" tabIndex={-1}>
      <header className="site-header">
        <div className="header-container">
          <Link className="brand-wordmark" href="/">
            <span className="brand-icon">L</span>
            <span>lastbite</span>
          </Link>
          <span className="workspace-badge-sim">Ambiente de demonstração</span>
        </div>
      </header>

      <div style={{ maxWidth: "760px", margin: "64px auto", padding: "0 24px", width: "100%" }}>
        <h1 className="hero-headline" style={{ fontSize: "clamp(2rem, 4vw, 3rem)", textAlign: "left", marginBottom: "12px" }}>
          Explore a demonstração
        </h1>
        <p className="hero-lead" style={{ textAlign: "left", margin: "0 0 36px 0", maxWidth: "600px" }}>
          Navegue livremente entre os perfis sem necessidade de login ou dados pessoais reais.
        </p>

        <div className="role-grid" aria-label="Perfis da demonstração">
          {roles.map((role) => (
            <Link href={role.href} className={role.href === "/central" ? "role-entry role-entry-featured" : "role-entry"} key={role.href}>
              <div className="role-entry-info">
                <strong>{role.title}</strong>
                <span>{role.detail}</span>
              </div>
              <span className="role-entry-arrow" aria-hidden="true">→</span>
            </Link>
          ))}
        </div>

        <p style={{ marginTop: "32px", fontSize: "12px", color: "var(--muted)", lineHeight: "1.5" }}>
          Todos os registros, parceiros e horários são sintéticos e destinados unicamente a demonstrar a viabilidade técnica e a lógica do sistema.
        </p>
      </div>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <Link href="/">← Voltar para a página inicial</Link>
          <span>Hack Brasil 2026</span>
        </div>
      </footer>
    </main>
  );
}
