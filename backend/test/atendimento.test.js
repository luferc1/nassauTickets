import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { criarServico } from './helpers.js';

const A1 = { login: 'atendente1', guiche: 1 };
const A2 = { login: 'gestor', guiche: 2 };

describe('numeração das senhas', () => {
  it('segue o modelo YYMMDD-PPSQ com sequência por tipo e 3 dígitos', () => {
    const { servico } = criarServico();
    assert.equal(servico.emitir('SP').numero, '261129-SP001');
    assert.equal(servico.emitir('SP').numero, '261129-SP002');
    assert.equal(servico.emitir('SG').numero, '261129-SG001');
    assert.equal(servico.emitir('SE').numero, '261129-SE001');
  });

  it('reinicia a sequência todo dia', () => {
    const { servico, relogio } = criarServico();
    servico.emitir('SG');
    relogio.definir('2026-11-30T09:00:00-03:00');
    assert.equal(servico.emitir('SG').numero, '261130-SG001');
  });

  it('rejeita tipo inválido', () => {
    const { servico } = criarServico();
    assert.throws(() => servico.emitir('XX'), { code: 'TIPO_INVALIDO' });
    assert.throws(() => servico.emitir('toString'), { code: 'TIPO_INVALIDO' });
  });
});

describe('ordem de chamada (prioridades)', () => {
  it('3 SP, 2 SE e 4 SG são chamadas na ordem SP,SE,SP,SE,SP,SG,SG,SG,SG', () => {
    const { servico } = criarServico();
    for (let i = 0; i < 4; i++) servico.emitir('SG');
    for (let i = 0; i < 2; i++) servico.emitir('SE');
    for (let i = 0; i < 3; i++) servico.emitir('SP');

    const ordem = [];
    for (let i = 0; i < 9; i++) {
      const t = servico.chamarProxima(A1);
      ordem.push(t.tipo);
      servico.iniciarAtendimento(A1);
      servico.finalizarAtendimento(A1);
    }
    assert.deepEqual(ordem, ['SP', 'SE', 'SP', 'SE', 'SP', 'SG', 'SG', 'SG', 'SG']);
  });

  it('dentro do mesmo tipo respeita a ordem de emissão (FIFO)', () => {
    const { servico } = criarServico();
    servico.emitir('SG');
    servico.emitir('SG');
    assert.equal(servico.chamarProxima(A1).numero, '261129-SG001');
  });

  it('fila vazia retorna null', () => {
    const { servico } = criarServico();
    assert.equal(servico.chamarProxima(A1), null);
  });

  it('uma SP emitida depois ainda passa na frente das SG que já esperavam', () => {
    const { servico } = criarServico();
    servico.emitir('SG');
    servico.emitir('SP');
    assert.equal(servico.chamarProxima(A1).tipo, 'SP');
  });
});

describe('máquina de estados', () => {
  it('fluxo normal: AGUARDANDO -> CHAMADA -> EM_ATENDIMENTO -> ATENDIDA', () => {
    const { servico } = criarServico();
    servico.emitir('SG');
    const t = servico.chamarProxima(A1);
    assert.equal(t.estado, 'CHAMADA');
    assert.equal(servico.iniciarAtendimento(A1).estado, 'EM_ATENDIMENTO');
    assert.equal(servico.finalizarAtendimento(A1).estado, 'ATENDIDA');
    assert.deepEqual(
      t.historico.map((h) => h.estado),
      ['EMITIDA', 'AGUARDANDO', 'CHAMADA', 'EM_ATENDIMENTO', 'ATENDIDA'],
    );
  });

  it('chamar novamente leva a CHAMADA_NOVAMENTE e registra a segunda chamada', () => {
    const { servico } = criarServico();
    servico.emitir('SG');
    servico.chamarProxima(A1);
    const t = servico.chamarNovamente(A1);
    assert.equal(t.estado, 'CHAMADA_NOVAMENTE');
    assert.equal(t.chamadas.length, 2);
    assert.throws(() => servico.chamarNovamente(A1), { code: 'TRANSICAO_INVALIDA' });
  });

  it('não permite pular etapas', () => {
    const { servico } = criarServico();
    servico.emitir('SG');
    assert.throws(() => servico.iniciarAtendimento(A1), { code: 'SEM_SENHA_ATIVA' });
    servico.chamarProxima(A1);
    assert.throws(() => servico.finalizarAtendimento(A1), { code: 'TRANSICAO_INVALIDA' });
    assert.throws(() => servico.abandonar(A1), { code: 'TRANSICAO_INVALIDA' });
  });

  it('não chama outra senha enquanto a atual está em andamento', () => {
    const { servico } = criarServico();
    servico.emitir('SG');
    servico.emitir('SG');
    servico.chamarProxima(A1);
    assert.throws(() => servico.chamarProxima(A1), { code: 'TRANSICAO_INVALIDA' });
  });

  it('após 2 chamadas sem comparecer, chamar a próxima abandona a senha e segue a fila', () => {
    const { servico } = criarServico();
    servico.emitir('SG');
    servico.emitir('SG');
    const primeira = servico.chamarProxima(A1);
    servico.chamarNovamente(A1);
    const segunda = servico.chamarProxima(A1);
    assert.equal(primeira.estado, 'NAO_COMPARECEU');
    assert.equal(segunda.numero, '261129-SG002');
  });

  it('abandonar explicitamente após a segunda chamada', () => {
    const { servico } = criarServico();
    servico.emitir('SG');
    servico.chamarProxima(A1);
    servico.chamarNovamente(A1);
    assert.equal(servico.abandonar(A1).estado, 'NAO_COMPARECEU');
    assert.equal(servico.atual(1), null);
  });
});

describe('concorrência entre atendentes', () => {
  it('duas chamadas "simultâneas" recebem senhas diferentes, cada uma no seu guichê', () => {
    const { servico } = criarServico();
    servico.emitir('SG');
    servico.emitir('SG');
    const [a, b] = [servico.chamarProxima(A1), servico.chamarProxima(A2)];
    assert.notEqual(a.numero, b.numero);
    assert.equal(a.guiche, 1);
    assert.equal(b.guiche, 2);
  });

  it('com apenas uma senha na fila, só um atendente a recebe', () => {
    const { servico } = criarServico();
    servico.emitir('SG');
    const resultados = [servico.chamarProxima(A1), servico.chamarProxima(A2)];
    assert.equal(resultados.filter(Boolean).length, 1);
  });

  it('o ciclo de prioridade vale entre guichês: SP em um guichê, SE no outro', () => {
    const { servico } = criarServico();
    servico.emitir('SG');
    servico.emitir('SE');
    servico.emitir('SP');
    assert.equal(servico.chamarProxima(A1).tipo, 'SP');
    assert.equal(servico.chamarProxima(A2).tipo, 'SE');
  });
});

describe('painel de chamadas', () => {
  it('mostra no máximo as 5 últimas senhas chamadas, da mais recente para a mais antiga', () => {
    const { servico } = criarServico();
    for (let i = 0; i < 7; i++) servico.emitir('SG');
    for (let i = 0; i < 7; i++) {
      servico.chamarProxima(A1);
      servico.iniciarAtendimento(A1);
      servico.finalizarAtendimento(A1);
    }
    const painel = servico.painel();
    assert.equal(painel.length, 5);
    assert.equal(painel[0].numero, '261129-SG007');
    assert.equal(painel[4].numero, '261129-SG003');
  });

  it('não mostra a próxima senha (apenas senhas já chamadas)', () => {
    const { servico } = criarServico();
    servico.emitir('SG');
    servico.emitir('SG');
    servico.chamarProxima(A1);
    const numeros = servico.painel().map((p) => p.numero);
    assert.deepEqual(numeros, ['261129-SG001']);
  });

  it('marca "última chamada" quando a senha é chamada novamente', () => {
    const { servico } = criarServico();
    servico.emitir('SG');
    servico.chamarProxima(A1);
    assert.equal(servico.painel()[0].ultimaChamada, false);
    servico.chamarNovamente(A1);
    const p = servico.painel()[0];
    assert.equal(p.ultimaChamada, true);
    assert.equal(p.chamadaId, '261129-SG001#2'); // id muda: o painel repete o áudio
  });
});

describe('expediente 07h-17h', () => {
  const env = { ENFORCE_OFFICE_HOURS: 'true' };

  it('não emite nem chama fora do horário', () => {
    const { servico, relogio } = criarServico(env);
    relogio.definir('2026-11-29T06:59:00-03:00');
    assert.throws(() => servico.emitir('SG'), { code: 'FORA_DO_EXPEDIENTE' });
    relogio.definir('2026-11-29T17:00:00-03:00');
    assert.throws(() => servico.emitir('SG'), { code: 'FORA_DO_EXPEDIENTE' });
    assert.throws(() => servico.chamarProxima(A1), { code: 'FORA_DO_EXPEDIENTE' });
  });

  it('descarta as senhas que sobraram às 17h e permite concluir o atendimento em curso', () => {
    const { servico, relogio } = criarServico(env);
    relogio.definir('2026-11-29T16:50:00-03:00');
    servico.emitir('SG');
    servico.emitir('SG');
    servico.chamarProxima(A1);
    servico.iniciarAtendimento(A1);
    relogio.definir('2026-11-29T17:05:00-03:00');
    servico.aplicarExpediente();
    assert.equal(servico.finalizarAtendimento(A1).estado, 'ATENDIDA');
    const [, segunda] = servico.state.tickets;
    assert.equal(segunda.estado, 'DESCARTADA');
  });

  it('descarta senhas de dias anteriores mesmo sem impor o expediente', () => {
    const { servico, relogio } = criarServico();
    servico.emitir('SG');
    relogio.definir('2026-11-30T08:00:00-03:00');
    servico.emitir('SG');
    assert.equal(servico.state.tickets[0].estado, 'DESCARTADA');
    assert.equal(servico.chamarProxima(A1).numero, '261130-SG001');
  });
});
