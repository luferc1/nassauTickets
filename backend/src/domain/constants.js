// Tipos de senha
export const TIPOS = Object.freeze({
  SP: 'SP', // Senha Prioritária
  SG: 'SG', // Senha Geral
  SE: 'SE', // Senha para retirada de Exames
});

export const NOMES_TIPO = Object.freeze({
  SP: 'Prioritária',
  SG: 'Geral',
  SE: 'Retirada de exames',
});

// Máquina de estados da senha
export const ESTADOS = Object.freeze({
  EMITIDA: 'EMITIDA',
  AGUARDANDO: 'AGUARDANDO',
  CHAMADA: 'CHAMADA',
  CHAMADA_NOVAMENTE: 'CHAMADA_NOVAMENTE',
  EM_ATENDIMENTO: 'EM_ATENDIMENTO',
  ATENDIDA: 'ATENDIDA',
  NAO_COMPARECEU: 'NAO_COMPARECEU',
  // Estado terminal adicional: senhas que sobraram ao fim do expediente (descartadas).
  DESCARTADA: 'DESCARTADA',
});

// Transições permitidas
export const TRANSICOES = Object.freeze({
  EMITIDA: ['AGUARDANDO'],
  AGUARDANDO: ['CHAMADA', 'DESCARTADA'],
  CHAMADA: ['CHAMADA_NOVAMENTE', 'EM_ATENDIMENTO'],
  CHAMADA_NOVAMENTE: ['EM_ATENDIMENTO', 'NAO_COMPARECEU'],
  EM_ATENDIMENTO: ['ATENDIDA'],
  ATENDIDA: [],
  NAO_COMPARECEU: [],
  DESCARTADA: [],
});

// Estados em que a senha está "ocupando" um guichê
export const ESTADOS_ATIVOS = Object.freeze(['CHAMADA', 'CHAMADA_NOVAMENTE', 'EM_ATENDIMENTO']);

// Tempo Médio (TM) de referência, em minutos, conforme a especificação
export const TM_REFERENCIA = Object.freeze({ SP: 15, SG: 5, SE: 1 });

// Quantidade de senhas exibidas no painel
export const TAMANHO_PAINEL = 5;

// Percentual histórico de senhas emitidas que não são atendidas por responsabilidade do cliente
export const TAXA_NAO_ATENDIDAS = 0.05;

export const PERFIS = Object.freeze({ ATENDENTE: 'ATENDENTE', GESTOR: 'GESTOR' });
