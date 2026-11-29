import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { buscarSessao, entrar, gravarToken, lerToken, sair } from './services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(null); // { login, nome, guiche, perfis }
  const [carregando, setCarregando] = useState(Boolean(lerToken()));

  // Restaura a sessão ao recarregar a página
  useEffect(() => {
    if (!lerToken()) return;
    buscarSessao()
      .then(setSessao)
      .catch(() => gravarToken(null))
      .finally(() => setCarregando(false));
  }, []);

  const login = useCallback(async (dados) => {
    const resposta = await entrar(dados);
    gravarToken(resposta.token);
    setSessao({ ...resposta.usuario, guiche: resposta.guiche });
  }, []);

  const logout = useCallback(async () => {
    try {
      await sair();
    } catch {
      /* mesmo sem conexão, encerra a sessão local */
    }
    gravarToken(null);
    setSessao(null);
  }, []);

  const valor = useMemo(
    () => ({ sessao, carregando, login, logout, ehGestor: Boolean(sessao?.perfis?.includes('GESTOR')) }),
    [sessao, carregando, login, logout],
  );
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>');
  return ctx;
}
