import { useAuth } from './AuthContext.jsx';
import Layout from './components/Layout.jsx';
import { useHashRoute } from './hooks/useHashRoute.js';
import Atendente from './pages/Atendente.jsx';
import Gestor from './pages/Gestor.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Painel from './pages/Painel.jsx';
import Totem from './pages/Totem.jsx';

export default function App() {
  const rota = useHashRoute();
  const { sessao, carregando, ehGestor } = useAuth();

  // Totem e painel são públicos e rodam em tela cheia, sem menu.
  if (rota === '/totem') {
    return (
      <Layout simples>
        <Totem />
      </Layout>
    );
  }
  if (rota === '/painel') {
    return (
      <Layout simples>
        <Painel />
      </Layout>
    );
  }

  let conteudo;
  if (rota === '/atendente' || rota === '/gestor') {
    if (carregando) conteudo = <p>Carregando…</p>;
    else if (!sessao) conteudo = <Login />;
    else if (rota === '/gestor' && !ehGestor) conteudo = <p className="banner banner-erro" role="alert">Acesso restrito ao gestor.</p>;
    else conteudo = rota === '/gestor' ? <Gestor /> : <Atendente />;
  } else {
    conteudo = <Home />;
  }

  return <Layout rotaAtual={rota}>{conteudo}</Layout>;
}
