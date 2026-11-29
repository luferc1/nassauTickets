import { useAuth } from '../AuthContext.jsx';

const LINKS = [
  { rota: '/totem', texto: 'Totem' },
  { rota: '/painel', texto: 'Painel' },
  { rota: '/atendente', texto: 'Atendimento' },
];

export default function Layout({ rotaAtual, children, simples = false }) {
  const { sessao, ehGestor, logout } = useAuth();

  // Totem e painel rodam em telas dedicadas: sem menu de navegação.
  if (simples) {
    return (
      <>
        <a className="pular-conteudo" href="#conteudo" onClick={(e) => { e.preventDefault(); document.getElementById('conteudo')?.focus(); }}>
          Pular para o conteúdo
        </a>
        <main id="conteudo" tabIndex={-1} className="tela-cheia">
          {children}
        </main>
      </>
    );
  }

  return (
    <>
      <a className="pular-conteudo" href="#conteudo" onClick={(e) => { e.preventDefault(); document.getElementById('conteudo')?.focus(); }}>
        Pular para o conteúdo
      </a>
      <header className="cabecalho">
        <a className="marca" href="#/">
          <img src="/favicon.svg" alt="" width="32" height="32" />
          <span>nassauTickets</span>
        </a>
        <nav aria-label="Principal">
          <ul>
            {LINKS.map((l) => (
              <li key={l.rota}>
                <a href={`#${l.rota}`} aria-current={rotaAtual === l.rota ? 'page' : undefined}>
                  {l.texto}
                </a>
              </li>
            ))}
            {ehGestor && (
              <li>
                <a href="#/gestor" aria-current={rotaAtual === '/gestor' ? 'page' : undefined}>
                  Gestão
                </a>
              </li>
            )}
          </ul>
        </nav>
        {sessao && (
          <div className="usuario">
            <span>
              {sessao.nome} · Guichê {sessao.guiche}
            </span>
            <button type="button" className="btn btn-secundario" onClick={logout}>
              Sair
            </button>
          </div>
        )}
      </header>
      <main id="conteudo" tabIndex={-1} className="conteudo">
        {children}
      </main>
    </>
  );
}
