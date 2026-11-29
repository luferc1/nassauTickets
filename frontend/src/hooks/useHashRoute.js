import { useEffect, useState } from 'react';

// Roteamento mínimo por hash (#/painel, #/totem...), sem dependências externas.
export function useHashRoute() {
  const ler = () => window.location.hash.replace(/^#/, '') || '/';
  const [rota, setRota] = useState(ler);

  useEffect(() => {
    const aoMudar = () => setRota(ler());
    window.addEventListener('hashchange', aoMudar);
    return () => window.removeEventListener('hashchange', aoMudar);
  }, []);

  return rota;
}

export function irPara(rota) {
  window.location.hash = rota;
}
