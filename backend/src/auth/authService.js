import { PERFIS } from '../domain/constants.js';
import { erros } from '../domain/errors.js';
import { hashSenha, verificarSenha } from './senha.js';
import { assinarToken, verificarToken } from './token.js';

const MAX_TENTATIVAS = 5;
const JANELA_MS = 15 * 60 * 1000;

export class AuthService {
  constructor({ store, config, agora = () => new Date() }) {
    this.store = store;
    this.config = config;
    this.agora = agora;
    this.tentativas = new Map(); // login -> [timestamps de falhas]
  }

  /** Cria os usuários iniciais (um gestor e um atendente) se ainda não existirem. */
  semear() {
    if (this.store.state.usuarios.length > 0) return;
    this.store.state.usuarios.push(
      {
        login: 'gestor',
        nome: 'Gestor do Laboratório',
        perfis: [PERFIS.ATENDENTE, PERFIS.GESTOR],
        senhaHash: hashSenha(this.config.seedGestorSenha),
      },
      {
        login: 'atendente1',
        nome: 'Atendente 1',
        perfis: [PERFIS.ATENDENTE],
        senhaHash: hashSenha(this.config.seedAtendenteSenha),
      },
    );
    this.store.salvar();
  }

  _publico(u) {
    return { login: u.login, nome: u.nome, perfis: u.perfis };
  }

  _bloqueado(login) {
    const agora = this.agora().getTime();
    const falhas = (this.tentativas.get(login) ?? []).filter((t) => agora - t < JANELA_MS);
    this.tentativas.set(login, falhas);
    return falhas.length >= MAX_TENTATIVAS;
  }

  login({ usuario, senha, guiche }) {
    const login = String(usuario ?? '').trim().toLowerCase();
    if (this._bloqueado(login)) throw erros.muitasTentativas();

    const user = this.store.state.usuarios.find((u) => u.login === login);
    // Verifica sempre um hash para não revelar (por tempo) se o usuário existe.
    const ok = user ? verificarSenha(String(senha ?? ''), user.senhaHash) : false;
    if (!ok) {
      this.tentativas.get(login).push(this.agora().getTime());
      throw erros.credenciais();
    }
    this.tentativas.delete(login);

    const g = Number(guiche);
    if (!Number.isInteger(g) || g < 1 || g > this.config.guiches) throw erros.guicheInvalido();
    const ocupante = this.store.guichesEmUso.get(g);
    if (ocupante && ocupante !== login) throw erros.guicheOcupado(g);

    // Libera guichê anterior deste mesmo usuário (se houver) e ocupa o novo.
    for (const [num, quem] of this.store.guichesEmUso) if (quem === login) this.store.guichesEmUso.delete(num);
    this.store.guichesEmUso.set(g, login);

    const token = assinarToken(
      { sub: login, guiche: g, perfis: user.perfis },
      this.config.authSecret,
      this.config.tokenTtlSeconds,
      this.agora().getTime(),
    );
    return { token, usuario: this._publico(user), guiche: g };
  }

  logout(sessao) {
    if (this.store.guichesEmUso.get(sessao.guiche) === sessao.login) {
      this.store.guichesEmUso.delete(sessao.guiche);
    }
  }

  /** Valida o token e devolve a sessão { login, guiche, perfis } ou lança erro 401. */
  autenticar(token) {
    const payload = verificarToken(token, this.config.authSecret, this.agora().getTime());
    if (!payload) throw erros.naoAutenticado();
    const user = this.store.state.usuarios.find((u) => u.login === payload.sub);
    if (!user) throw erros.naoAutenticado();
    return { login: user.login, nome: user.nome, guiche: payload.guiche, perfis: user.perfis };
  }

  // ---------- cadastros (apenas gestor) ----------

  listarUsuarios() {
    return this.store.state.usuarios.map((u) => this._publico(u));
  }

  criarUsuario({ login, nome, senha }) {
    const l = String(login ?? '').trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,30}$/.test(l)) {
      throw erros.dadosInvalidos('Login deve ter de 3 a 30 caracteres (letras, números, ponto, hífen ou sublinhado).');
    }
    if (!String(nome ?? '').trim()) throw erros.dadosInvalidos('Informe o nome do atendente.');
    if (String(senha ?? '').length < 8) throw erros.dadosInvalidos('A senha deve ter pelo menos 8 caracteres.');
    if (this.store.state.usuarios.some((u) => u.login === l)) throw erros.usuarioExiste();

    // A especificação prevê um único atendente com perfil de gestor: novos usuários são sempre atendentes.
    const novo = { login: l, nome: String(nome).trim(), perfis: [PERFIS.ATENDENTE], senhaHash: hashSenha(String(senha)) };
    this.store.state.usuarios.push(novo);
    this.store.salvar();
    return this._publico(novo);
  }
}
