import { ESTADOS, TM_REFERENCIA, TIPOS } from './constants.js';
import { minutosEntre } from './tempo.js';

const arred = (n) => (n === null ? null : Math.round(n * 100) / 100);
const media = (valores) => (valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : null);

/**
 * Monta o relatório (diário ou mensal) a partir das senhas do período.
 * Itens exigidos pela especificação: quantitativos gerais e por prioridade, relatório
 * detalhado, TM e relatório de auditoria.
 */
export function gerarRelatorio(senhas, periodo) {
  const ordenadas = [...senhas].sort((a, b) => a.emitidaEm.localeCompare(b.emitidaEm));
  const atendidas = ordenadas.filter((t) => t.estado === ESTADOS.ATENDIDA);

  const porTipo = {};
  for (const tipo of Object.keys(TIPOS)) {
    porTipo[tipo] = {
      emitidas: ordenadas.filter((t) => t.tipo === tipo).length,
      atendidas: atendidas.filter((t) => t.tipo === tipo).length,
    };
  }

  const duracoes = (lista) => lista.map((t) => minutosEntre(t.inicioEm, t.fimEm));
  const tempoMedio = { geral: arred(media(duracoes(atendidas))) };
  for (const tipo of Object.keys(TIPOS)) {
    tempoMedio[tipo] = arred(media(duracoes(atendidas.filter((t) => t.tipo === tipo))));
  }

  // Detalhado: campos de atendimento ficam em branco (null) quando a senha não foi atendida.
  const detalhado = ordenadas.map((t) => {
    const atendida = t.estado === ESTADOS.ATENDIDA;
    return {
      numero: t.numero,
      tipo: t.tipo,
      estado: t.estado,
      emitidaEm: t.emitidaEm,
      atendidaEm: atendida ? t.inicioEm : null,
      guiche: atendida ? t.guiche : null,
    };
  });

  // Auditoria: uma linha por senha que chegou a ser chamada.
  const auditoria = ordenadas
    .filter((t) => t.chamadas.length > 0)
    .map((t) => ({
      atendente: t.atendente,
      guiche: t.guiche,
      senha: t.numero,
      primeiraChamada: t.chamadas[0]?.em ?? null,
      segundaChamada: t.chamadas[1]?.em ?? null,
      inicioAtendimento: t.inicioEm,
      fimAtendimento: t.fimEm,
      resultado: t.estado,
    }));

  return {
    periodo,
    totais: { emitidas: ordenadas.length, atendidas: atendidas.length },
    porTipo,
    tempoMedio,
    tempoMedioReferencia: TM_REFERENCIA,
    detalhado,
    auditoria,
  };
}

/**
 * Proposta de acompanhamento de desempenho (desafio da especificação):
 * indicadores comparados ao TM de referência de cada tipo de senha.
 */
export function gerarDesempenho(senhas) {
  const atendidas = senhas.filter((t) => t.estado === ESTADOS.ATENDIDA);
  const chamadas = senhas.filter((t) => t.chamadas.length > 0);

  const esperas = chamadas.map((t) => minutosEntre(t.emitidaEm, t.chamadas[0].em));
  const naoCompareceu = senhas.filter((t) => t.estado === ESTADOS.NAO_COMPARECEU).length;
  const descartadas = senhas.filter((t) => t.estado === ESTADOS.DESCARTADA).length;

  const porTipo = {};
  for (const tipo of Object.keys(TIPOS)) {
    const doTipo = atendidas.filter((t) => t.tipo === tipo);
    const tm = media(doTipo.map((t) => minutosEntre(t.inicioEm, t.fimEm)));
    porTipo[tipo] = {
      atendidas: doTipo.length,
      tmReal: arred(tm),
      tmReferencia: TM_REFERENCIA[tipo],
      desvio: tm === null ? null : arred(tm - TM_REFERENCIA[tipo]),
    };
  }

  const porGuiche = {};
  for (const t of atendidas) {
    porGuiche[t.guiche] ??= { atendidas: 0, minutos: 0 };
    porGuiche[t.guiche].atendidas += 1;
    porGuiche[t.guiche].minutos += minutosEntre(t.inicioEm, t.fimEm);
  }
  for (const g of Object.values(porGuiche)) g.minutos = arred(g.minutos);

  const emitidas = senhas.length;
  return {
    emitidas,
    atendidas: atendidas.length,
    taxaAbandono: emitidas ? arred(naoCompareceu / emitidas) : null,
    taxaDescarte: emitidas ? arred(descartadas / emitidas) : null,
    esperaMediaMinutos: arred(media(esperas)),
    esperaMaximaMinutos: esperas.length ? arred(Math.max(...esperas)) : null,
    porTipo,
    porGuiche,
  };
}
