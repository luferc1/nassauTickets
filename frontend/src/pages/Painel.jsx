import { useEffect, useRef, useState } from 'react';
import ErrorBanner from '../components/ErrorBanner.jsx';
import { usePolling } from '../hooks/usePolling.js';
import { buscarPainel } from '../services/api.js';
import { audioSuportado, falar, montarTextoChamada } from '../utils/audio.js';
import { NOMES_TIPO } from '../utils/format.js';

export default function Painel() {
  const { dados, erro, atualizadoEm } = usePolling(buscarPainel, 2000);
  const [audioAtivo, setAudioAtivo] = useState(false);
  const vistas = useRef(null); // ids de chamadas já tratadas (null = ainda não carregou)

  const senhas = dados?.senhas ?? [];

  // Fala as chamadas novas (inclusive "chamar novamente", que gera um novo chamadaId)
  useEffect(() => {
    if (!dados) return;
    if (vistas.current === null) {
      vistas.current = new Set(senhas.map((s) => s.chamadaId)); // primeira carga: não fala o histórico
      return;
    }
    const novas = senhas.filter((s) => !vistas.current.has(s.chamadaId)).reverse(); // da mais antiga para a mais nova
    novas.forEach((s) => {
      vistas.current.add(s.chamadaId);
      if (audioAtivo) falar(montarTextoChamada(s));
    });
  }, [dados, audioAtivo]); // eslint-disable-line react-hooks/exhaustive-deps

  const [atual, ...anteriores] = senhas;

  return (
    <section className="painel">
      <header className="painel-topo">
        <h1>Painel de chamadas</h1>
        {audioSuportado() && (
          <button type="button" className="btn btn-secundario" aria-pressed={audioAtivo} onClick={() => setAudioAtivo((v) => !v)}>
            {audioAtivo ? '🔊 Áudio ativado' : '🔇 Ativar áudio'}
          </button>
        )}
      </header>

      <ErrorBanner erro={erro} atualizadoEm={atualizadoEm} />

      <div aria-live="polite" aria-atomic="true">
        {atual ? (
          <div className={`painel-atual tipo-${atual.tipo}`}>
            {atual.ultimaChamada && <p className="painel-ultima">Última chamada</p>}
            <p className="painel-numero">{atual.numero}</p>
            <p className="painel-guiche">Guichê {atual.guiche}</p>
            <p className="painel-tipo">{NOMES_TIPO[atual.tipo]}</p>
          </div>
        ) : (
          <p className="painel-vazio">Aguardando a primeira chamada…</p>
        )}
      </div>

      {anteriores.length > 0 && (
        <>
          <h2>Últimas chamadas</h2>
          <ol className="painel-lista">
            {anteriores.map((s) => (
              <li key={s.chamadaId} className={`tipo-${s.tipo}`}>
                <span className="painel-lista-numero">{s.numero}</span>
                <span>Guichê {s.guiche}</span>
                {s.ultimaChamada && <span className="selo">Última chamada</span>}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
