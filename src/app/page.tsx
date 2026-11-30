import Link from "next/link";

const steps = [
  {
    title: "Registro do excedente",
    detail: "O doador informa porções, horário e tipo de alimento para avaliação imediata.",
  },
  {
    title: "Pareamento logístico",
    detail: "A central cruza capacidade de atendimento e prioriza lotes pelo prazo de validade.",
  },
  {
    title: "Distribuição monitorada",
    detail: "A rota assegura a entrega dentro da janela segura de consumo de cada lote.",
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
            <a href="#como-funciona">Como funciona</a>
            <a href="#impacto">Impacto</a>
          </nav>
          <Link href="/acesso" className="btn btn-primary">
            Entrar na plataforma
          </Link>
        </div>
      </header>

      <section className="landing-hero-stage" aria-labelledby="hero-title">
        <div className="hero-stage-inner">
          <h1 id="hero-title" className="hero-headline">
            Alimentos resgatados com rota inteligente e entrega no prazo.
          </h1>
          <p className="hero-lead">
            Conectamos excedentes de cozinhas e mercados a pontos de distribuição comunitária com controle estrito de perecibilidade.
          </p>
          <div className="hero-action-row">
            <Link href="/acesso" className="btn btn-primary">
              Acessar demonstração
            </Link>
            <a href="#como-funciona" className="btn btn-secondary">
              Ver funcionamento
            </a>
          </div>

          <div className="hero-workbench-preview" role="region" aria-label="Prévia da operação logística">
            <div className="workbench-bar">
              <span>Fluxo operacional simulado</span>
              <span>Cenário de teste · Dados fictícios</span>
            </div>
            <div className="workbench-grid">
              <div className="workbench-cell">
                <h2 className="workbench-cell-title">Oferta identificada</h2>
                <p className="workbench-cell-desc">
                  30 marmitas lacradas registradas por cozinha comercial com janela de 120 minutos.
                </p>
                <span className="workbench-cell-meta">Lote triado e aceito</span>
              </div>
              <div className="workbench-cell">
                <h2 className="workbench-cell-title">Destino pareado</h2>
                <p className="workbench-cell-desc">
                  Cozinha Comunitária selecionada por capacidade disponível e proximidade geográfica.
                </p>
                <span className="workbench-cell-meta">Distância: 4.8 km</span>
              </div>
              <div className="workbench-cell">
                <h2 className="workbench-cell-title">Previsão no destino</h2>
                <p className="workbench-cell-desc">
                  Tempo estimado de trânsito em 18 minutos, com folga garantida para distribuição.
                </p>
                <span className="workbench-cell-meta">Entregue no prazo</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="content-section" id="como-funciona">
        <h2 className="section-headline">
          Logística focada em tempo de consumo
        </h2>
        <p className="section-lead">
          Operação transparente com dados estruturados para doadores, centrais de triagem e beneficiários.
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
            <small>Food Waste Index Report 2024 · Contexto global de referência</small>
          </div>
        </div>
      </section>

      <section className="landing-cta-block">
        <div>
          <h2>Pronto para testar a logística?</h2>
          <p>Explore os perfis de doador, central de distribuição e ponto de recebimento.</p>
        </div>
        <Link href="/acesso" className="btn">
          Iniciar navegação
        </Link>
      </section>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <Link className="brand-wordmark" href="/">
            <span className="brand-icon">L</span>
            <span>lastbite</span>
          </Link>
          <span>Demonstração do Hack Brasil 2026 com dados sintéticos e estimativas logísticas.</span>
          <a href="https://hackbrasil.com" target="_blank" rel="noreferrer">
            Hack Brasil
          </a>
        </div>
      </footer>
    </main>
  );
}
