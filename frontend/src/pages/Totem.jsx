import { useEffect, useRef, useState } from 'react';
import ErrorBanner from '../components/ErrorBanner.jsx';
import SenhaCartao from '../components/SenhaCartao.jsx';
import { usePolling } from '../hooks/usePolling.js';
import { emitirSenha, verificarSaude } from '../services/api.js';
import { NOMES_TIPO } from '../utils/format.js';

const OPCOES = [
  { tipo: 'SG', descricao: 'Atendimento geral' },
  { tipo: 'SP', descricao: 'Idosos, gestantes, pessoas com deficiência, lactantes' },
  { tipo: 'SE', descricao: 'Retirada de resultados de exames' },
];

const SEGUNDOS_NA_TELA = 12;

export default function Totem() {
  const [emitida, setEmitida] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);
  const timer = useRef(null);

  // Monitora a disponibilidade do servidor para desabilitar os botões em caso de falha
  const { erro: erroSaude } = usePolling(verificarSaude, 5000);
  const indisponivel = Boolean(erroSaude);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function retirar(tipo) {
    if (enviando) return; // evita emissão dupla por toques repetidos
    setEnviando(true);
    setErro(null);
    try {
      const senha = await emitirSenha(tipo);
      setEmitida(senha);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setEmitida(null), SEGUNDOS_NA_TELA * 1000);
    } catch (e) {
      setErro(e);
    } finally {
      setEnviando(false);
    }
  }

  if (emitida) {
    return (
      <section className="totem" aria-live="assertive">
        <h1>Sua senha</h1>
        <SenhaCartao senha={emitida} destaque />
        <p className="lead">
          Aguarde ser chamado no painel. Pessoas à sua frente (estimativa): <strong>{emitida.aguardandoNaFrente}</strong>
        </p>
        <button type="button" className="btn btn-grande" onClick={() => setEmitida(null)}>
          Retirar outra senha
        </button>
      </section>
    );
  }

  return (
    <section className="totem">
      <h1>Retire sua senha</h1>
      <p className="lead">Toque no tipo de atendimento desejado.</p>

      {indisponivel && (
        <ErrorBanner>
          <strong>Sistema temporariamente indisponível.</strong> Procure a recepção para ser atendido.
        </ErrorBanner>
      )}
      <ErrorBanner erro={erro} />

      <div className="totem-botoes">
        {OPCOES.map((o) => (
          <button
            key={o.tipo}
            type="button"
            className={`btn btn-totem tipo-${o.tipo}`}
            disabled={enviando || indisponivel}
            onClick={() => retirar(o.tipo)}
          >
            <span className="btn-totem-titulo">{NOMES_TIPO[o.tipo]}</span>
            <span className="btn-totem-desc">{o.descricao}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
