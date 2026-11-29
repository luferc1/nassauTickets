import express from 'express';
import { AuthService } from './auth/authService.js';
import { AtendimentoService } from './domain/atendimentoService.js';
import { PERFIS } from './domain/constants.js';
import { DomainError, erros } from './domain/errors.js';
import { gerarDesempenho, gerarRelatorio } from './domain/relatorios.js';
import { MemoryStore } from './store/memoryStore.js';

/**
 * Cria a aplicação Express. Recebe dependências opcionais para facilitar testes
 * (relógio e store injetáveis).
 */
export function criarApp({ config, store = new MemoryStore({ dataFile: config.dataFile }), agora = () => new Date() }) {
  const atendimento = new AtendimentoService({ store, config, agora });
  const auth = new AuthService({ store, config, agora });
  auth.semear();

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb' }));
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.set('X-Content-Type-Options', 'nosniff');
    next();
  });

  // ---------- middlewares ----------
  const exigirLogin = (req, _res, next) => {
    const cab = req.get('authorization') ?? '';
    const token = cab.startsWith('Bearer ') ? cab.slice(7) : '';
    req.sessao = auth.autenticar(token); // lança 401 se inválido
    next();
  };
  const exigirGestor = (req, _res, next) => {
    if (!req.sessao.perfis.includes(PERFIS.GESTOR)) throw erros.proibido();
    next();
  };
  const contexto = (req) => ({ login: req.sessao.login, guiche: req.sessao.guiche });

  // ---------- público (totem e painel) ----------
  app.get('/api/saude', (_req, res) => res.json({ status: 'ok', hora: agora().toISOString() }));

  app.post('/api/senhas', (req, res) => {
    const ticket = atendimento.emitir(req.body?.tipo);
    res.status(201).json({
      numero: ticket.numero,
      tipo: ticket.tipo,
      emitidaEm: ticket.emitidaEm,
      aguardandoNaFrente: ticket.aguardandoNaFrente,
    });
  });

  app.get('/api/painel', (_req, res) => res.json({ senhas: atendimento.painel(), hora: agora().toISOString() }));

  // ---------- autenticação ----------
  app.post('/api/auth/login', (req, res) => res.json(auth.login(req.body ?? {})));
  app.post('/api/auth/logout', exigirLogin, (req, res) => {
    auth.logout({ login: req.sessao.login, guiche: req.sessao.guiche });
    res.status(204).end();
  });
  app.get('/api/auth/eu', exigirLogin, (req, res) => res.json(req.sessao));

  // ---------- atendente ----------
  app.get('/api/atendimento/atual', exigirLogin, (req, res) =>
    res.json({ senha: atendimento.atual(req.sessao.guiche), fila: atendimento.resumoFila() }),
  );
  app.post('/api/atendimento/chamar', exigirLogin, (req, res) => {
    const senha = atendimento.chamarProxima(contexto(req));
    res.json({ senha, fila: atendimento.resumoFila() });
  });
  app.post('/api/atendimento/chamar-novamente', exigirLogin, (req, res) =>
    res.json({ senha: atendimento.chamarNovamente(contexto(req)) }),
  );
  app.post('/api/atendimento/iniciar', exigirLogin, (req, res) =>
    res.json({ senha: atendimento.iniciarAtendimento(contexto(req)) }),
  );
  app.post('/api/atendimento/finalizar', exigirLogin, (req, res) =>
    res.json({ senha: atendimento.finalizarAtendimento(contexto(req)) }),
  );
  app.post('/api/atendimento/abandonar', exigirLogin, (req, res) =>
    res.json({ senha: atendimento.abandonar(contexto(req)) }),
  );

  // ---------- gestor ----------
  const dataValida = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s ?? '');
  const mesValido = (s) => /^\d{4}-\d{2}$/.test(s ?? '');

  app.get('/api/relatorios/diario', exigirLogin, exigirGestor, (req, res) => {
    if (!dataValida(req.query.data)) throw erros.dadosInvalidos('Informe a data no formato AAAA-MM-DD.');
    res.json(gerarRelatorio(atendimento.senhasDoPeriodo(req.query.data), { tipo: 'diario', referencia: req.query.data }));
  });
  app.get('/api/relatorios/mensal', exigirLogin, exigirGestor, (req, res) => {
    if (!mesValido(req.query.mes)) throw erros.dadosInvalidos('Informe o mês no formato AAAA-MM.');
    res.json(gerarRelatorio(atendimento.senhasDoPeriodo(req.query.mes), { tipo: 'mensal', referencia: req.query.mes }));
  });
  app.get('/api/relatorios/desempenho', exigirLogin, exigirGestor, (req, res) => {
    const ref = req.query.referencia;
    if (!dataValida(ref) && !mesValido(ref)) throw erros.dadosInvalidos('Informe a referência como AAAA-MM-DD ou AAAA-MM.');
    res.json({ referencia: ref, ...gerarDesempenho(atendimento.senhasDoPeriodo(ref)) });
  });

  app.get('/api/usuarios', exigirLogin, exigirGestor, (_req, res) => res.json({ usuarios: auth.listarUsuarios() }));
  app.post('/api/usuarios', exigirLogin, exigirGestor, (req, res) =>
    res.status(201).json(auth.criarUsuario(req.body ?? {})),
  );

  // ---------- erros ----------
  app.use('/api', (_req, res) => res.status(404).json({ erro: { codigo: 'NAO_ENCONTRADO', mensagem: 'Rota não encontrada.' } }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof DomainError) {
      return res.status(err.status).json({ erro: { codigo: err.code, mensagem: err.message } });
    }
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ erro: { codigo: 'JSON_INVALIDO', mensagem: 'Corpo da requisição inválido.' } });
    }
    console.error('[erro]', err);
    res.status(500).json({ erro: { codigo: 'ERRO_INTERNO', mensagem: 'Erro interno do servidor.' } });
  });

  return { app, atendimento, auth, store };
}
