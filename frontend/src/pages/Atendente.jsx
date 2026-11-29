import { useState } from 'react';
import { useAuth } from '../AuthContext.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import SenhaCartao from '../components/SenhaCartao.jsx';
import { usePolling } from '../hooks/usePolling.js';
import { acaoAtendimento, buscarAtual } from '../services/api.js';

export default function Atendente() {
  const { logout } = useAuth();
  const { dados, erro, atualizadoEm, recarregar } = usePolling(buscarAtual, 3000);
  const [ocupado, setOcupado] = useState(false);
  const [erroAcao, setErroAcao] = useState(null);
  const [aviso, setAviso] = useState('');

  const senha = dados?.senha ?? null;
  const fila = dados?.fila;
  const estado = senha?.estado;

  async function executar(acao, mensagemVazia) {
    if (ocupado) return;
    setOcupado(true);
    setErroAcao(null);
    setAviso('');
    try {
      const resposta = await acaoAtendimento(acao);
      if (acao === 'chamar' && !resposta.senha) setAviso(mensagemVazia ?? 'Não há senhas aguardando.');
      recarregar();
    } catch (e) {
      if (e.status === 401) await logout(); // sessão expirada
      else setErroAcao(e);
    } finally {
      setOcupado(false);
    }
  }

  const podeChamarProxima = !senha || estado === 'CHAMADA_NOVAMENTE';

  return (
    <section>
      <h1>Atendimento</h1>
      <ErrorBanner erro={erro} atualizadoEm={atualizadoEm} />
      <ErrorBanner erro={erroAcao} />

      {fila && (
        <p className="fila-resumo" aria-live="polite">
          Na fila: <strong>{fila.total}</strong> · Prioritárias: {fila.aguardando.SP} · Exames: {fila.aguardando.SE} · Gerais: {fila.aguardando.SG}
        </p>
      )}

      <div className="atendimento-atual" aria-live="polite">
        {senha ? (
          <SenhaCartao senha={senha} destaque />
        ) : (
          <p className="painel-vazio">Nenhuma senha em atendimento neste guichê.</p>
        )}
        {aviso && <p className="banner banner-info">{aviso}</p>}
      </div>

      <div className="acoes">
        <button type="button" className="btn btn-primario btn-grande" disabled={ocupado || !podeChamarProxima} onClick={() => executar('chamar')}>
          {estado === 'CHAMADA_NOVAMENTE' ? 'Não compareceu: chamar próxima' : 'Chamar próxima'}
        </button>
        <button type="button" className="btn btn-grande" disabled={ocupado || estado !== 'CHAMADA'} onClick={() => executar('chamar-novamente')}>
          Chamar novamente
        </button>
        <button
          type="button"
          className="btn btn-grande"
          disabled={ocupado || (estado !== 'CHAMADA' && estado !== 'CHAMADA_NOVAMENTE')}
          onClick={() => executar('iniciar')}
        >
          Iniciar atendimento
        </button>
        <button type="button" className="btn btn-grande" disabled={ocupado || estado !== 'EM_ATENDIMENTO'} onClick={() => executar('finalizar')}>
          Finalizar atendimento
        </button>
        <button type="button" className="btn btn-secundario" disabled={ocupado || estado !== 'CHAMADA_NOVAMENTE'} onClick={() => executar('abandonar')}>
          Registrar não comparecimento
        </button>
      </div>
    </section>
  );
}
