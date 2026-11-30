import Link from "next/link";

const roles = [
  { title: "Empresa doadora", detail: "Cadastre um excedente e acompanhe a triagem.", href: "/doador", icon: "↗" },
  { title: "ONG / ponto de distribuição", detail: "Acompanhe entregas previstas e confirme recebimentos.", href: "/recebimento", icon: "⌖" },
  { title: "Central logística", detail: "Organize a fila e planeje entregas dentro do prazo.", href: "/central", icon: "⌁" },
];

export default function AccessPage() {
  return <main className="access-shell" id="main-content" tabIndex={-1}>
    <header className="access-nav"><Link className="wordmark" href="/"><span className="brand-mark">L</span>lastbite<span className="brand-dot">.</span></Link><span className="access-demo-label"><span className="live-dot" /> AMBIENTE DE DEMONSTRAÇÃO</span></header>
    <section className="access-content"><div className="access-intro"><p className="eyebrow">BEM-VINDO AO LASTBITE</p><h1>Escolha por onde<br />quer <em>começar.</em></h1><p>Entre em um perfil demonstrativo para explorar a operação. Nenhuma conta ou dado real é necessário.</p></div>
      <div className="role-list" aria-label="Perfis de demonstração">{roles.map((role, index) => <Link href={role.href} className="role-card" key={role.href}><span className={`role-icon role-icon-${index}`}>{role.icon}</span><span className="role-copy"><strong>{role.title}</strong><small>{role.detail}</small></span><span className="role-arrow" aria-hidden="true">↗</span></Link>)}
        <div className="access-divider"><span /> ou entre sem escolher um perfil <span /></div><Link href="/central" className="button button-dark juror-button">Entrar como jurado <span aria-hidden="true">→</span></Link>
      </div><p className="access-disclaimer">Perfis, empresas, organizações e registros são sintéticos. Esta demonstração não autoriza consumo nem substitui avaliação profissional.</p>
    </section><footer className="access-footer"><Link href="/">← Voltar ao início</Link><span>Hack Brasil 2026 · Logística &amp; automação</span></footer>
  </main>;
}
