import { useState } from 'react';
import Campo from '../components/Campo.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import Tabela from '../components/Tabela.jsx';
import { usePolling } from '../hooks/usePolling.js';
import { buscarDesempenho, buscarRelatorio, criarUsuario, listarUsuarios } from '../services/api.js';
import {
  NOMES_ESTADO,
  NOMES_TIPO,
  formatarDataHora,
  formatarMinutos,
  formatarPercentual,
  hojeISO,
} from '../utils/format.js';

const ABAS = [
  { id: 'relatorios', titulo: 'Relatórios' },
  { id: 'desempenho', titulo: 'Desempenho' },
  { id: 'usuarios', titulo: 'Atendentes' },
];

export default function Gestor() {
  const [aba, setAba] = useState('relatorios');
  return (
    <section>
      <h1>Gestão</h1>
      <div role="tablist" aria-label="Seções da gestão" className="abas">
        {ABAS.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            id={`aba-${a.id}`}
            aria-selected={aba === a.id}
            aria-controls={`painel-${a.id}`}
            className={`aba ${aba === a.id ? 'aba-ativa' : ''}`}
            onClick={() => setAba(a.id)}
          >
            {a.titulo}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`painel-${aba}`} aria-labelledby={`aba-${aba}`}>
        {aba === 'relatorios' && <Relatorios />}
        {aba === 'desempenho' && <Desempenho />}
        {aba === 'usuarios' && <Usuarios />}
      </div>
    </section>
  );
}

// ---------- seletor de período compartilhado ----------
function SeletorPeriodo({ modo, setModo, referencia, setReferencia, onGerar, carregando, permitirMensal = true }) {
  const mudarModo = (novo) => {
    setModo(novo);
    setReferencia(novo === 'mensal' ? hojeISO().slice(0, 7) : hojeISO());
  };
  return (
    <form
      className="filtros"
      onSubmit={(e) => {
        e.preventDefault();
        onGerar();
      }}
    >
      {permitirMensal && (
        <div className="campo">
          <label htmlFor="modo">Período</label>
          <select id="modo" value={modo} onChange={(e) => mudarModo(e.target.value)}>
            <option value="diario">Diário</option>
            <option value="mensal">Mensal</option>
          </select>
        </div>
      )}
      <Campo rotulo={modo === 'mensal' ? 'Mês' : 'Data'} tipo={modo === 'mensal' ? 'month' : 'date'} valor={referencia} onChange={setReferencia} required />
      <button type="submit" className="btn btn-primario" disabled={carregando}>
        {carregando ? 'Gerando…' : 'Gerar'}
      </button>
    </form>
  );
}

// ---------- relatórios ----------
function Relatorios() {
  const [modo, setModo] = useState('diario');
  const [referencia, setReferencia] = useState(hojeISO());
  const [rel, setRel] = useState(null);
  const [erro, setErro] = useState(null);
  const [carregando, setCarregando] = useState(false);

  async function gerar() {
    setCarregando(true);
    setErro(null);
    try {
      setRel(await buscarRelatorio(modo, referencia));
    } catch (e) {
      setErro(e);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div>
      <SeletorPeriodo modo={modo} setModo={setModo} referencia={referencia} setReferencia={setReferencia} onGerar={gerar} carregando={carregando} />
      <ErrorBanner erro={erro} />
      {rel && (
        <>
          <p className="lead">
            Emitidas: <strong>{rel.totais.emitidas}</strong> · Atendidas: <strong>{rel.totais.atendidas}</strong> · TM geral:{' '}
            <strong>{formatarMinutos(rel.tempoMedio.geral)}</strong>
          </p>

          <Tabela
            legenda="Quantitativo e tempo médio por prioridade"
            colunas={[
              { chave: 'tipo', titulo: 'Tipo', render: (l) => `${l.tipo} · ${NOMES_TIPO[l.tipo]}` },
              { chave: 'emitidas', titulo: 'Emitidas' },
              { chave: 'atendidas', titulo: 'Atendidas' },
              { chave: 'tm', titulo: 'TM real', render: (l) => formatarMinutos(rel.tempoMedio[l.tipo]) },
              { chave: 'ref', titulo: 'TM referência', render: (l) => formatarMinutos(rel.tempoMedioReferencia[l.tipo]) },
            ]}
            linhas={Object.entries(rel.porTipo).map(([tipo, v]) => ({ chaveLinha: tipo, tipo, ...v }))}
          />

          <Tabela
            legenda="Relatório detalhado das senhas"
            colunas={[
              { chave: 'numero', titulo: 'Senha' },
              { chave: 'tipo', titulo: 'Tipo' },
              { chave: 'estado', titulo: 'Situação', render: (l) => NOMES_ESTADO[l.estado] ?? l.estado },
              { chave: 'emitidaEm', titulo: 'Emissão', render: (l) => formatarDataHora(l.emitidaEm) },
              { chave: 'atendidaEm', titulo: 'Atendimento', render: (l) => formatarDataHora(l.atendidaEm) },
              { chave: 'guiche', titulo: 'Guichê' },
            ]}
            linhas={rel.detalhado}
          />

          <Tabela
            legenda="Relatório de auditoria"
            colunas={[
              { chave: 'atendente', titulo: 'Atendente' },
              { chave: 'guiche', titulo: 'Guichê' },
              { chave: 'senha', titulo: 'Senha' },
              { chave: 'primeiraChamada', titulo: '1ª chamada', render: (l) => formatarDataHora(l.primeiraChamada) },
              { chave: 'segundaChamada', titulo: '2ª chamada', render: (l) => formatarDataHora(l.segundaChamada) },
              { chave: 'inicioAtendimento', titulo: 'Início', render: (l) => formatarDataHora(l.inicioAtendimento) },
              { chave: 'fimAtendimento', titulo: 'Fim', render: (l) => formatarDataHora(l.fimAtendimento) },
            ]}
            linhas={rel.auditoria}
          />
        </>
      )}
    </div>
  );
}

// ---------- desempenho ----------
function Desempenho() {
  const [modo, setModo] = useState('diario');
  const [referencia, setReferencia] = useState(hojeISO());
  const [d, setD] = useState(null);
  const [erro, setErro] = useState(null);
  const [carregando, setCarregando] = useState(false);

  async function gerar() {
    setCarregando(true);
    setErro(null);
    try {
      setD(await buscarDesempenho(referencia));
    } catch (e) {
      setErro(e);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div>
      <SeletorPeriodo modo={modo} setModo={setModo} referencia={referencia} setReferencia={setReferencia} onGerar={gerar} carregando={carregando} />
      <ErrorBanner erro={erro} />
      {d && (
        <>
          <ul className="indicadores">
            <li><span>Emitidas</span><strong>{d.emitidas}</strong></li>
            <li><span>Atendidas</span><strong>{d.atendidas}</strong></li>
            <li><span>Espera média</span><strong>{formatarMinutos(d.esperaMediaMinutos)}</strong></li>
            <li><span>Espera máxima</span><strong>{formatarMinutos(d.esperaMaximaMinutos)}</strong></li>
            <li><span>Não compareceram</span><strong>{formatarPercentual(d.taxaAbandono)}</strong></li>
            <li><span>Descartadas</span><strong>{formatarPercentual(d.taxaDescarte)}</strong></li>
          </ul>
          <Tabela
            legenda="TM real x referência por tipo de senha"
            colunas={[
              { chave: 'tipo', titulo: 'Tipo' },
              { chave: 'atendidas', titulo: 'Atendidas' },
              { chave: 'tmReal', titulo: 'TM real', render: (l) => formatarMinutos(l.tmReal) },
              { chave: 'tmReferencia', titulo: 'TM referência', render: (l) => formatarMinutos(l.tmReferencia) },
              { chave: 'desvio', titulo: 'Desvio', render: (l) => formatarMinutos(l.desvio) },
            ]}
            linhas={Object.entries(d.porTipo).map(([tipo, v]) => ({ chaveLinha: tipo, tipo, ...v }))}
          />
          <Tabela
            legenda="Produtividade por guichê"
            colunas={[
              { chave: 'guiche', titulo: 'Guichê' },
              { chave: 'atendidas', titulo: 'Atendimentos' },
              { chave: 'minutos', titulo: 'Tempo atendendo', render: (l) => formatarMinutos(l.minutos) },
            ]}
            linhas={Object.entries(d.porGuiche).map(([guiche, v]) => ({ chaveLinha: guiche, guiche, ...v }))}
          />
        </>
      )}
    </div>
  );
}

// ---------- cadastro de atendentes ----------
function Usuarios() {
  const { dados, erro, recarregar } = usePolling(listarUsuarios, 15000);
  const [form, setForm] = useState({ login: '', nome: '', senha: '' });
  const [erroForm, setErroForm] = useState(null);
  const [sucesso, setSucesso] = useState('');

  const atualizar = (campo) => (valor) => setForm((f) => ({ ...f, [campo]: valor }));

  async function cadastrar(e) {
    e.preventDefault();
    setErroForm(null);
    setSucesso('');
    try {
      const novo = await criarUsuario(form);
      setSucesso(`Atendente ${novo.nome} cadastrado.`);
      setForm({ login: '', nome: '', senha: '' });
      recarregar();
    } catch (err) {
      setErroForm(err);
    }
  }

  return (
    <div>
      <ErrorBanner erro={erro} />
      <Tabela
        legenda="Atendentes cadastrados"
        colunas={[
          { chave: 'login', titulo: 'Login' },
          { chave: 'nome', titulo: 'Nome' },
          { chave: 'perfis', titulo: 'Perfis', render: (l) => l.perfis.join(', ') },
        ]}
        linhas={(dados?.usuarios ?? []).map((u) => ({ ...u, chaveLinha: u.login }))}
      />
      <form className="cartao cartao-estreito" onSubmit={cadastrar}>
        <h2>Novo atendente</h2>
        <Campo rotulo="Login" valor={form.login} onChange={atualizar('login')} required />
        <Campo rotulo="Nome" valor={form.nome} onChange={atualizar('nome')} required />
        <Campo rotulo="Senha (mínimo 8 caracteres)" tipo="password" valor={form.senha} onChange={atualizar('senha')} minLength={8} required />
        <ErrorBanner erro={erroForm} />
        {sucesso && <p className="banner banner-ok" role="status">{sucesso}</p>}
        <button type="submit" className="btn btn-primario">Cadastrar</button>
      </form>
    </div>
  );
}
