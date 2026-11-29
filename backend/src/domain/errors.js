export class DomainError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
    this.status = status;
  }
}

export const erros = {
  tipoInvalido: () => new DomainError('TIPO_INVALIDO', 'Tipo de senha inválido. Use SP, SG ou SE.', 400),
  foraExpediente: () =>
    new DomainError('FORA_DO_EXPEDIENTE', 'Fora do horário de expediente (07h às 17h).', 409),
  semSenhaAtiva: () => new DomainError('SEM_SENHA_ATIVA', 'Não há senha em atendimento neste guichê.', 409),
  transicaoInvalida: (msg) => new DomainError('TRANSICAO_INVALIDA', msg, 409),
  naoAutenticado: () => new DomainError('NAO_AUTENTICADO', 'Autenticação necessária.', 401),
  proibido: () => new DomainError('PROIBIDO', 'Você não tem permissão para esta ação.', 403),
  credenciais: () => new DomainError('CREDENCIAIS_INVALIDAS', 'Usuário ou senha inválidos.', 401),
  guicheOcupado: (g) => new DomainError('GUICHE_OCUPADO', `O guichê ${g} já está em uso por outro atendente.`, 409),
  guicheInvalido: () => new DomainError('GUICHE_INVALIDO', 'Guichê inválido.', 400),
  muitasTentativas: () =>
    new DomainError('MUITAS_TENTATIVAS', 'Muitas tentativas de login. Aguarde alguns minutos.', 429),
  dadosInvalidos: (msg) => new DomainError('DADOS_INVALIDOS', msg, 400),
  usuarioExiste: () => new DomainError('USUARIO_EXISTE', 'Já existe um usuário com esse login.', 409),
};
