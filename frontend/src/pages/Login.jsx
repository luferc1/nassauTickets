import { useState } from 'react';
import { useAuth } from '../AuthContext.jsx';
import Campo from '../components/Campo.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';

const GUICHES = [1, 2, 3, 4];

export default function Login() {
  const { login } = useAuth();
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [guiche, setGuiche] = useState(1);
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      await login({ usuario, senha, guiche });
    } catch (err) {
      setErro(err);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="cartao cartao-estreito">
      <h1>Entrar</h1>
      <form onSubmit={enviar}>
        <Campo rotulo="Usuário" valor={usuario} onChange={setUsuario} autoComplete="username" required />
        <Campo rotulo="Senha" tipo="password" valor={senha} onChange={setSenha} autoComplete="current-password" required />
        <div className="campo">
          <label htmlFor="guiche">Guichê</label>
          <select id="guiche" value={guiche} onChange={(e) => setGuiche(Number(e.target.value))}>
            {GUICHES.map((g) => (
              <option key={g} value={g}>
                Guichê {g}
              </option>
            ))}
          </select>
        </div>
        <ErrorBanner erro={erro} />
        <button type="submit" className="btn btn-primario" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </section>
  );
}
