import { useEffect, useRef, useState } from 'react';

/**
 * Executa `buscar` periodicamente. Mantém o último dado recebido quando uma requisição
 * falha (o painel continua mostrando as informações anteriores) e tenta reconectar com
 * intervalo crescente (backoff) até o limite de 15 s.
 */
export function usePolling(buscar, intervaloMs, { ativo = true } = {}) {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  const [atualizadoEm, setAtualizadoEm] = useState(null);
  const buscarRef = useRef(buscar);
  buscarRef.current = buscar;
  const recarregarRef = useRef(() => {});

  useEffect(() => {
    if (!ativo) return undefined;
    let cancelado = false;
    let timer = null;
    let falhas = 0;

    async function ciclo() {
      try {
        const resultado = await buscarRef.current();
        if (cancelado) return;
        setDados(resultado);
        setErro(null);
        setAtualizadoEm(new Date());
        falhas = 0;
      } catch (e) {
        if (cancelado) return;
        setErro(e);
        falhas += 1;
      }
      if (!cancelado) {
        const espera = Math.min(intervaloMs * 2 ** Math.min(falhas, 3), 15000);
        timer = setTimeout(ciclo, espera);
      }
    }

    recarregarRef.current = () => {
      clearTimeout(timer);
      ciclo();
    };
    ciclo();
    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [intervaloMs, ativo]);

  return { dados, erro, atualizadoEm, recarregar: () => recarregarRef.current() };
}
