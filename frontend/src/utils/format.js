export const NOMES_TIPO = {
  SP: 'Prioritária',
  SG: 'Geral',
  SE: 'Retirada de exames',
};

export const NOMES_ESTADO = {
  EMITIDA: 'Emitida',
  AGUARDANDO: 'Aguardando',
  CHAMADA: 'Chamada',
  CHAMADA_NOVAMENTE: 'Chamada novamente',
  EM_ATENDIMENTO: 'Em atendimento',
  ATENDIDA: 'Atendida',
  NAO_COMPARECEU: 'Não compareceu',
  DESCARTADA: 'Descartada',
};

export function formatarDataHora(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatarHora(dataOuIso) {
  if (!dataOuIso) return '';
  return new Date(dataOuIso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function formatarMinutos(valor) {
  return valor === null || valor === undefined ? '—' : `${valor.toLocaleString('pt-BR')} min`;
}

export function formatarPercentual(valor) {
  return valor === null || valor === undefined ? '—' : `${(valor * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
}

export function hojeISO() {
  return new Date().toLocaleDateString('en-CA'); // AAAA-MM-DD no fuso do navegador
}
