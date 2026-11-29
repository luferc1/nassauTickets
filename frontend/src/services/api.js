// Cliente HTTP da API (JSON). Concentra token, timeout e tratamento de erros.

const CHAVE_TOKEN = 'nassautickets.token';
const TIMEOUT_MS = 5000;

export class ApiError extends Error {
  constructor(mensagem, { codigo = 'ERRO', status = 0, semConexao = false } = {}) {
    super(mensagem);
    this.codigo = codigo;
    this.status = status;
    this.semConexao = semConexao; // true quando o servidor não respondeu (queda, rede, timeout)
  }
}

export function lerToken() {
  try {
    return sessionStorage.getItem(CHAVE_TOKEN);
  } catch {
    return null;
  }
}

export function gravarToken(token) {
  try {
    if (token) sessionStorage.setItem(CHAVE_TOKEN, token);
    else sessionStorage.removeItem(CHAVE_TOKEN);
  } catch {
    /* armazenamento indisponível: a sessão vale só até recarregar a página */
  }
}

async function requisitar(metodo, caminho, corpo) {
  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), TIMEOUT_MS);
  const token = lerToken();

  let resposta;
  try {
    resposta = await fetch(`/api${caminho}`, {
      method: metodo,
      headers: {
        ...(corpo ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: corpo ? JSON.stringify(corpo) : undefined,
      signal: controle.signal,
    });
  } catch {
    throw new ApiError('Sem comunicação com o servidor.', { codigo: 'SEM_CONEXAO', semConexao: true });
  } finally {
    clearTimeout(timer);
  }

  if (resposta.status === 204) return null;

  let dados = null;
  try {
    dados = await resposta.json();
  } catch {
    // Proxy/servidor fora do ar costuma devolver HTML ou corpo vazio (502/503/504)
    if (resposta.status >= 500) {
      throw new ApiError('Serviço temporariamente indisponível.', { codigo: 'INDISPONIVEL', status: resposta.status, semConexao: true });
    }
  }
  if (!resposta.ok) {
    throw new ApiError(dados?.erro?.mensagem ?? 'Erro ao processar a solicitação.', {
      codigo: dados?.erro?.codigo ?? 'ERRO',
      status: resposta.status,
      semConexao: resposta.status >= 502 && resposta.status <= 504,
    });
  }
  return dados;
}

export const api = {
  get: (caminho) => requisitar('GET', caminho),
  post: (caminho, corpo) => requisitar('POST', caminho, corpo ?? {}),
};

// ---------- funções de alto nível usadas pelas páginas ----------
export const emitirSenha = (tipo) => api.post('/senhas', { tipo });
export const buscarPainel = () => api.get('/painel');
export const verificarSaude = () => api.get('/saude');

export const entrar = (dados) => api.post('/auth/login', dados);
export const sair = () => api.post('/auth/logout');
export const buscarSessao = () => api.get('/auth/eu');

export const buscarAtual = () => api.get('/atendimento/atual');
export const acaoAtendimento = (acao) => api.post(`/atendimento/${acao}`);

export const buscarRelatorio = (modo, referencia) =>
  api.get(modo === 'mensal' ? `/relatorios/mensal?mes=${referencia}` : `/relatorios/diario?data=${referencia}`);
export const buscarDesempenho = (referencia) => api.get(`/relatorios/desempenho?referencia=${referencia}`);
export const listarUsuarios = () => api.get('/usuarios');
export const criarUsuario = (dados) => api.post('/usuarios', dados);
