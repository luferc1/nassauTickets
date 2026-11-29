export default function Home() {
  return (
    <section>
      <h1>nassauTickets</h1>
      <p className="lead">Sistema de controle de atendimento do Laboratório de Análises Clínicas.</p>
      <ul className="cards-home">
        <li>
          <a href="#/totem">
            <strong>Totem</strong>
            <span>Cliente: retire sua senha (anônimo).</span>
          </a>
        </li>
        <li>
          <a href="#/painel">
            <strong>Painel de chamadas</strong>
            <span>Tela da sala de espera com as últimas senhas chamadas.</span>
          </a>
        </li>
        <li>
          <a href="#/atendente">
            <strong>Atendimento</strong>
            <span>Atendentes: chamar, iniciar e finalizar atendimentos.</span>
          </a>
        </li>
      </ul>
    </section>
  );
}
