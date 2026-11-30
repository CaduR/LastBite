import Link from "next/link";

const steps = [
  {
    title: "Restaurante",
    detail: "Registra o alimento, as porções, a disponibilidade e escolhe um receptor parceiro.",
  },
  {
    title: "Organização receptora",
    detail: "Avalia cada oferta e registra o aceite ou a recusa antes de qualquer movimentação.",
  },
  {
    title: "Entrega e recebimento",
    detail: "O restaurante entrega ou uma equipe coleta. O receptor confirma a chegada e o histórico fica disponível aos parceiros.",
  },
];

export default function Home() {
  return (
    <main className="landing-shell" id="main-content" tabIndex={-1}>
      <header className="site-header">
        <div className="header-container">
          <Link className="brand-wordmark" href="/" aria-label="LastBite, início">
            <span className="brand-icon">L</span>
            <span>lastbite</span>
          </Link>
          <nav className="site-nav" aria-label="Navegação principal">
            <a href="#como-funciona">Para organizações</a>
            <Link href="/rede">Rede de ajuda</Link>
          </nav>
          <Link href="/acesso" className="btn btn-primary">
            Área de parceiros
          </Link>
        </div>
      </header>

      <section className="landing-hero-stage" aria-labelledby="hero-title">
        <div className="hero-stage-inner">
          <p className="demo-label">Operação inicial em Bauru · SP</p>
          <h1 id="hero-title" className="hero-headline">
            Do excedente à entrega, antes que o tempo acabe.
          </h1>
          <p className="hero-lead">
            Restaurantes e organizações parceiras coordenam ofertas, aceite, coleta ou entrega e confirmação de recebimento em um único fluxo.
          </p>
          <div className="hero-action-row">
            <Link href="/acesso" className="btn btn-primary">
              Acessar operação
            </Link>
            <Link href="/rede" className="btn btn-secondary">Encontrar locais de ajuda</Link>
          </div>

          <section className="hero-workbench-preview" role="region" aria-labelledby="operation-flow-title">
            <div className="workbench-bar">
              <span id="operation-flow-title">Fluxo de doação</span>
              <span>Oferta · Aceite · Recebimento</span>
            </div>
            <div className="workbench-grid">
              <div className="workbench-cell">
                <h2 className="workbench-cell-title">1. Registrar a oferta</h2>
                <p className="workbench-cell-desc">
                  Informe alimento, porções, horário disponível, prazo e receptor parceiro.
                </p>
                <span className="workbench-cell-meta">Restaurante</span>
              </div>
              <div className="workbench-cell">
                <h2 className="workbench-cell-title">2. Confirmar o aceite</h2>
                <p className="workbench-cell-desc">
                  A organização receptora avalia as condições e registra sua decisão.
                </p>
                <span className="workbench-cell-meta">Organização receptora</span>
              </div>
              <div className="workbench-cell">
                <h2 className="workbench-cell-title">3. Registrar a entrega</h2>
                <p className="workbench-cell-desc">
                  Acompanhe a entrega ou coleta e confirme o recebimento no destino.
                </p>
                <span className="workbench-cell-meta">Histórico compartilhado</span>
              </div>
            </div>
          </section>
        </div>
      </section>

      <section className="content-section" id="como-funciona">
        <h2 className="section-headline">Responsabilidades claras para cada parceiro</h2>
        <p className="section-lead">
          O LastBite organiza o registro e o acompanhamento. Cada organização decide sobre a oferta e confirma suas próprias etapas.
        </p>

        <div className="features-grid">
          {steps.map((step) => (
            <article className="feature-card" key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="impact-stage" id="impacto">
        <div className="impact-panel">
          <div>
            <h2 className="section-headline">
              O desperdício alimentar é um problema de tempo e distribuição
            </h2>
            <p className="section-lead" style={{ marginBottom: "24px" }}>
              A estratégia brasileira de redução de perdas estimula a articulação ágil entre estabelecimentos doadores e redes de segurança alimentar.
            </p>
            <a
              href="https://www.gov.br/mds/pt-br/acoes-e-programas/promocao-da-alimentacao-adequada-e-saudavel/reducao-de-perdas-e-desperdicio-de-alimentos"
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary"
            >
              Consultar estratégia do Ministério do Desenvolvimento Social
            </a>
          </div>

          <div className="impact-stat-card">
            <div className="impact-number">28%</div>
            <p>
              dos alimentos desperdiçados mundialmente em 2022 vieram de serviços de alimentação, conforme apurado pelo PNUMA.
            </p>
            <small>Contexto global · Food Waste Index Report 2024</small>
          </div>
        </div>
      </section>

      <section className="landing-cta-block">
        <div>
          <h2>Procura um serviço de apoio na sua cidade?</h2>
          <p>Consulte locais públicos de ajuda por município e confira diretamente as informações da instituição.</p>
        </div>
        <Link href="/rede" className="btn">
          Abrir rede de ajuda
        </Link>
      </section>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <Link className="brand-wordmark" href="/">
            <span className="brand-icon" aria-hidden="true">L</span>
            <span>lastbite</span>
          </Link>
          <span>Operação piloto em Bauru · Confirme disponibilidade e horários com cada instituição.</span>
          <a href="https://hackbrasil.com" target="_blank" rel="noreferrer">
            Hack Brasil
          </a>
        </div>
      </footer>
    </main>
  );
}
