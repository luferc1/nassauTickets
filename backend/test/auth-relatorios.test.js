import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AuthService } from '../src/auth/authService.js';
import { assinarToken, verificarToken } from '../src/auth/token.js';
import { gerarDesempenho, gerarRelatorio } from '../src/domain/relatorios.js';
import { criarServico } from './helpers.js';

function criarAuth(env = {}) {
  const ctx = criarServico(env);
  const auth = new AuthService({ store: ctx.store, config: ctx.config, agora: ctx.relogio });
  auth.semear();
  return { ...ctx, auth };
}

describe('autenticação', () => {
  it('faz login, ocupa o guichê e valida o token', () => {
    const { auth, config } = criarAuth();
    const r = auth.login({ usuario: 'gestor', senha: config.seedGestorSenha, guiche: 2 });
    const sessao = auth.autenticar(r.token);
    assert.equal(sessao.login, 'gestor');
    assert.equal(sessao.guiche, 2);
    assert.ok(sessao.perfis.includes('GESTOR'));
  });

  it('rejeita senha errada e não revela se o usuário existe', () => {
    const { auth } = criarAuth();
    assert.throws(() => auth.login({ usuario: 'gestor', senha: 'errada', guiche: 1 }), { code: 'CREDENCIAIS_INVALIDAS' });
    assert.throws(() => auth.login({ usuario: 'naoexiste', senha: 'x', guiche: 1 }), { code: 'CREDENCIAIS_INVALIDAS' });
  });

  it('bloqueia após 5 tentativas falhas', () => {
    const { auth } = criarAuth();
    for (let i = 0; i < 5; i++) {
      assert.throws(() => auth.login({ usuario: 'gestor', senha: 'errada', guiche: 1 }), { code: 'CREDENCIAIS_INVALIDAS' });
    }
    assert.throws(() => auth.login({ usuario: 'gestor', senha: 'errada', guiche: 1 }), { code: 'MUITAS_TENTATIVAS' });
  });

  it('impede dois atendentes no mesmo guichê e libera no logout', () => {
    const { auth, config } = criarAuth();
    const a = auth.login({ usuario: 'gestor', senha: config.seedGestorSenha, guiche: 1 });
    assert.throws(
      () => auth.login({ usuario: 'atendente1', senha: config.seedAtendenteSenha, guiche: 1 }),
      { code: 'GUICHE_OCUPADO' },
    );
    auth.logout({ login: 'gestor', guiche: a.guiche });
    assert.doesNotThrow(() => auth.login({ usuario: 'atendente1', senha: config.seedAtendenteSenha, guiche: 1 }));
  });

  it('valida o guichê informado', () => {
    const { auth, config } = criarAuth();
    assert.throws(() => auth.login({ usuario: 'gestor', senha: config.seedGestorSenha, guiche: 99 }), { code: 'GUICHE_INVALIDO' });
  });

  it('só cria usuários com perfil de atendente (único gestor)', () => {
    const { auth } = criarAuth();
    const novo = auth.criarUsuario({ login: 'maria', nome: 'Maria', senha: 'senha-forte-1' });
    assert.deepEqual(novo.perfis, ['ATENDENTE']);
    assert.throws(() => auth.criarUsuario({ login: 'maria', nome: 'Maria', senha: 'senha-forte-1' }), { code: 'USUARIO_EXISTE' });
    assert.throws(() => auth.criarUsuario({ login: 'jo', nome: 'Jo', senha: 'senha-forte-1' }), { code: 'DADOS_INVALIDOS' });
    assert.throws(() => auth.criarUsuario({ login: 'carlos', nome: 'Carlos', senha: 'curta' }), { code: 'DADOS_INVALIDOS' });
  });

  it('token adulterado ou expirado é rejeitado', () => {
    const t = assinarToken({ sub: 'x' }, 'segredo', 60, 0);
    assert.ok(verificarToken(t, 'segredo', 30_000));
    assert.equal(verificarToken(t, 'segredo', 61_000), null);
    assert.equal(verificarToken(t, 'outro-segredo', 30_000), null);
    assert.equal(verificarToken(`${t}x`, 'segredo', 30_000), null);
  });
});

describe('relatórios', () => {
  function cenario() {
    const ctx = criarServico();
    const { servico, relogio } = ctx;
    const A = { login: 'atendente1', guiche: 1 };
    servico.emitir('SP'); // será atendida (15 min)
    servico.emitir('SG'); // será atendida (5 min)
    servico.emitir('SG'); // não comparece
    servico.emitir('SE'); // fica aguardando
    servico.chamarProxima(A); // SP
    relogio.avancarMinutos(2);
    servico.iniciarAtendimento(A);
    relogio.avancarMinutos(15);
    servico.finalizarAtendimento(A);
    servico.chamarProxima(A); // SE (após SP)
    servico.iniciarAtendimento(A);
    relogio.avancarMinutos(1);
    servico.finalizarAtendimento(A);
    servico.chamarProxima(A); // SG001
    servico.iniciarAtendimento(A);
    relogio.avancarMinutos(5);
    servico.finalizarAtendimento(A);
    servico.chamarProxima(A); // SG002
    servico.chamarNovamente(A);
    servico.abandonar(A);
    return ctx;
  }

  it('totais, quantitativos por prioridade e TM', () => {
    const { servico } = cenario();
    const r = gerarRelatorio(servico.senhasDoPeriodo('2026-11-29'), { tipo: 'diario', referencia: '2026-11-29' });
    assert.deepEqual(r.totais, { emitidas: 4, atendidas: 3 });
    assert.deepEqual(r.porTipo.SG, { emitidas: 2, atendidas: 1 });
    assert.equal(r.tempoMedio.SP, 15);
    assert.equal(r.tempoMedio.SG, 5);
    assert.equal(r.tempoMedio.SE, 1);
  });

  it('detalhado deixa em branco os campos de atendimento das não atendidas', () => {
    const { servico } = cenario();
    const r = gerarRelatorio(servico.senhasDoPeriodo('2026-11'), { tipo: 'mensal', referencia: '2026-11' });
    const naoAtendida = r.detalhado.find((d) => d.numero === '261129-SG002');
    assert.equal(naoAtendida.atendidaEm, null);
    assert.equal(naoAtendida.guiche, null);
    const atendida = r.detalhado.find((d) => d.numero === '261129-SP001');
    assert.equal(atendida.guiche, 1);
  });

  it('auditoria registra primeira/segunda chamada, início e fim', () => {
    const { servico } = cenario();
    const r = gerarRelatorio(servico.senhasDoPeriodo('2026-11-29'), {});
    const linha = r.auditoria.find((a) => a.senha === '261129-SG002');
    assert.equal(linha.atendente, 'atendente1');
    assert.ok(linha.primeiraChamada && linha.segundaChamada);
    assert.equal(linha.inicioAtendimento, null);
    assert.equal(linha.resultado, 'NAO_COMPARECEU');
  });

  it('desempenho compara o TM real com o de referência', () => {
    const { servico } = cenario();
    const d = gerarDesempenho(servico.senhasDoPeriodo('2026-11-29'));
    assert.equal(d.porTipo.SP.desvio, 0);
    assert.equal(d.taxaAbandono, 0.25);
    assert.equal(d.porGuiche[1].atendidas, 3);
  });
});
