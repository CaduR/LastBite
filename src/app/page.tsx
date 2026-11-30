import Link from "next/link";

const steps = [
  ["01", "Oferta pronta", "Uma empresa registra o excedente com porções, horário e modalidade."],
  ["02", "Destino compatível", "A central cruza demanda e capacidade para sugerir o melhor destino."],
  ["03", "Entrega no prazo", "A rota verifica a janela de cada lote e acompanha o recebimento."],
];

export default function Home() {
  return (
    <main className="landing-shell" id="main-content" tabIndex={-1}>
      <header className="landing-nav">
        <Link className="wordmark" href="/" aria-label="LastBite, início"><span className="brand-mark">L</span>lastbite<span className="brand-dot">.</span></Link>
        <nav aria-label="Navegação principal"><a href="#como-funciona">Como funciona</a><a href="#impacto">Impacto</a></nav>
        <Link href="/acesso" className="button button-dark">Entrar na plataforma <span aria-hidden="true">↗</span></Link>
      </header>

      <section className="landing-hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow"><span className="live-dot" /> LOGÍSTICA QUE REDUZ DESPERDÍCIO</p>
          <h1 id="hero-title">O excedente de hoje pode alimentar alguém <em>hoje.</em></h1>
          <p className="hero-lede">Conectamos ofertas de alimentos a pontos de distribuição e organizamos cada entrega dentro da janela do lote.</p>
          <div className="hero-actions"><Link href="/acesso" className="button button-lime">Conhecer a plataforma <span aria-hidden="true">→</span></Link><a className="text-link" href="#como-funciona">Ver como funciona <span aria-hidden="true">↓</span></a></div>
          <p className="synthetic-note"><span aria-hidden="true">✳</span> Demonstração com organizações e dados fictícios.</p>
        </div>
        <div className="hero-art" role="img" aria-label="Ilustração de uma rota conectando uma oferta a um ponto de distribuição">
          <div className="art-topline"><span>OPERAÇÃO SIMULADA</span><span>● AO VIVO</span></div><div className="route-orbit orbit-one" /><div className="route-orbit orbit-two" /><div className="route-path"><i /><i /><i /></div>
          <div className="food-stamp">↓<small>RESGATADO</small></div>
          <div className="art-card donor-card"><span className="art-icon">✳</span><div><b>Oferta pronta</b><small>30 porções · Cozinha Aurora</small></div><span className="status-pill">NA FILA</span></div>
          <div className="art-card destination-card"><span className="art-icon art-icon-orange">⌖</span><div><b>Destino encontrado</b><small>Cozinha Comunitária · 18 min</small></div><span className="status-pill status-orange">NO PRAZO</span></div>
          <div className="art-caption">DO EXCEDENTE À ENTREGA, ANTES QUE O TEMPO ACABE.</div>
        </div>
      </section>

      <section className="proof-strip" aria-label="Cenário sintético da demonstração"><div><strong>6</strong><span>doadores fictícios</span></div><div><strong>4</strong><span>pontos de distribuição</span></div><div><strong>1</strong><span>objetivo: entregar no prazo</span></div><p>Um cenário controlado para explorar o fluxo completo.</p></section>

      <section className="how-section" id="como-funciona"><div className="section-heading"><p className="eyebrow">DO PRIMEIRO ALERTA À ENTREGA</p><h2>Menos desperdício começa com uma boa rota.</h2><p>Uma operação simples de acompanhar para quem doa, organiza e recebe.</p></div><div className="steps-grid">{steps.map(([number, title, detail]) => <article className="step-card" key={number}><span className="step-number">{number}</span><h3>{title}</h3><p>{detail}</p></article>)}</div></section>

      <section className="impact-section" id="impacto"><div><p className="eyebrow">POR QUE ISSO IMPORTA</p><h2>O desperdício é um desafio de logística e de acesso.</h2><p>A estratégia brasileira de redução de perdas e desperdício incentiva a redistribuição de alimentos e a articulação entre bancos e redes de alimentos.</p><a className="source-link" href="https://www.gov.br/mds/pt-br/acoes-e-programas/promocao-da-alimentacao-adequada-e-saudavel/reducao-de-perdas-e-desperdicio-de-alimentos" target="_blank" rel="noreferrer">Conheça a estratégia no Ministério do Desenvolvimento e Assistência Social ↗</a></div><div className="impact-fact"><strong>28<span>%</span></strong><p>dos alimentos desperdiçados globalmente em 2022 vieram de serviços de alimentação, segundo o relatório do PNUMA citado pelo MDS.</p><small>Dado global · PNUMA, Food Waste Index Report 2024</small></div><p className="impact-caveat">Este dado contextualiza o problema e não representa um resultado medido pelo LastBite. Os indicadores da demonstração são estimativas sobre dados sintéticos.</p></section>

      <section className="landing-cta"><div><p className="eyebrow">PRONTO PARA EXPLORAR?</p><h2>Veja o LastBite em ação.</h2><p>Acesse como jurado, empresa doadora, ONG ou central logística.</p></div><Link href="/acesso" className="button button-lime">Abrir demonstração <span aria-hidden="true">→</span></Link></section>
      <footer className="landing-footer"><Link className="wordmark" href="/"><span className="brand-mark">L</span>lastbite<span className="brand-dot">.</span></Link><span>Projeto demonstrativo do Hack Brasil 2026 · Sem uso para decisões sanitárias ou operação real.</span><a href="https://hackbrasil.com" target="_blank" rel="noreferrer">Hack Brasil ↗</a></footer>
    </main>
  );
}
