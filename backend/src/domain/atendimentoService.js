import { ESTADOS, ESTADOS_ATIVOS, TIPOS, TRANSICOES, TAMANHO_PAINEL } from './constants.js';
import { erros } from './errors.js';
import { escolherProximoTipo } from './fila.js';
import { dentroDoExpediente, partesNoFuso, prefixoNumeracao } from './tempo.js';

/**
 * Regras de negócio do atendimento: emissão, fila, chamada, atendimento e painel.
 *
 * Concorrência: cada método público é síncrono e executa de ponta a ponta sem "await".
 * Como o Node executa um único fluxo por vez, duas requisições de "chamar próxima" nunca
 * escolhem a mesma senha: a segunda enxerga a senha já marcada como CHAMADA pela primeira.
 */
export class AtendimentoService {
  constructor({ store, config, agora = () => new Date() }) {
    this.store = store;
    this.config = config;
    this.agora = agora;
  }

  get state() {
    return this.store.state;
  }

  // ---------- utilitários internos ----------

  _hoje(agora) {
    return partesNoFuso(agora, this.config.timezone).dataChave;
  }

  _mudarEstado(ticket, novo, agora) {
    if (!TRANSICOES[ticket.estado].includes(novo)) {
      throw erros.transicaoInvalida(`Transição inválida: ${ticket.estado} -> ${novo}.`);
    }
    ticket.estado = novo;
    ticket.historico.push({ estado: novo, em: agora.toISOString() });
  }

  _ticketAtivo(guiche) {
    return this.state.tickets.find((t) => t.guiche === guiche && ESTADOS_ATIVOS.includes(t.estado)) ?? null;
  }

  _exigirAtivo(guiche) {
    const t = this._ticketAtivo(guiche);
    if (!t) throw erros.semSenhaAtiva();
    return t;
  }

  _exigirExpediente(agora) {
    if (this.config.enforceOfficeHours && !dentroDoExpediente(agora, this.config)) {
      throw erros.foraExpediente();
    }
  }

  /**
   * Descarta senhas que sobraram: de dias anteriores (reinício diário) e, quando o
   * expediente é imposto, do dia atual após as 17h.
   */
  aplicarExpediente(agora = this.agora()) {
    const hoje = this._hoje(agora);
    const { hora } = partesNoFuso(agora, this.config.timezone);
    const fimDoDia = this.config.enforceOfficeHours && hora >= this.config.officeEndHour;
    let mudou = false;
    for (const t of this.state.tickets) {
      if (t.estado !== ESTADOS.AGUARDANDO) continue;
      if (t.data !== hoje || (t.data === hoje && fimDoDia)) {
        this._mudarEstado(t, ESTADOS.DESCARTADA, agora);
        mudou = true;
      }
    }
    if (mudou) this.store.salvar();
  }

  _abandonar(ticket, agora) {
    this._mudarEstado(ticket, ESTADOS.NAO_COMPARECEU, agora);
    ticket.encerradaEm = agora.toISOString();
  }

  // ---------- AC: totem ----------

  emitir(tipo) {
    const agora = this.agora();
    this.aplicarExpediente(agora);
    if (!Object.hasOwn(TIPOS, tipo)) throw erros.tipoInvalido();
    this._exigirExpediente(agora);

    const hoje = this._hoje(agora);
    const seqs = (this.state.sequencias[hoje] ??= { SP: 0, SG: 0, SE: 0 });
    seqs[tipo] += 1;
    const sequencia = seqs[tipo];

    const ticket = {
      numero: `${prefixoNumeracao(agora, this.config.timezone)}-${tipo}${String(sequencia).padStart(3, '0')}`,
      tipo,
      sequencia,
      data: hoje,
      estado: ESTADOS.EMITIDA,
      emitidaEm: agora.toISOString(),
      historico: [{ estado: ESTADOS.EMITIDA, em: agora.toISOString() }],
      chamadas: [],
      atendente: null,
      guiche: null,
      inicioEm: null,
      fimEm: null,
      encerradaEm: null,
    };
    this._mudarEstado(ticket, ESTADOS.AGUARDANDO, agora);
    this.state.tickets.push(ticket);
    this.store.salvar();
    return { ...ticket, aguardandoNaFrente: this._aFrente(ticket) };
  }

  // Quantidade de senhas aguardando que (em linhas gerais) estão antes na fila de espera
  _aFrente(ticket) {
    return this.state.tickets.filter(
      (t) => t.estado === ESTADOS.AGUARDANDO && t.data === ticket.data && t.numero !== ticket.numero &&
        (t.tipo === ticket.tipo ? t.sequencia < ticket.sequencia : t.tipo === 'SP'),
    ).length;
  }

  // ---------- AA: atendente ----------

  chamarProxima({ login, guiche }) {
    const agora = this.agora();
    this.aplicarExpediente(agora);
    this._exigirExpediente(agora);

    const atual = this._ticketAtivo(guiche);
    if (atual) {
      if (atual.estado === ESTADOS.CHAMADA_NOVAMENTE) {
        // Duas chamadas sem comparecimento: senha abandonada, o sistema passa para a próxima.
        this._abandonar(atual, agora);
      } else {
        throw erros.transicaoInvalida(
          'Há uma senha em andamento neste guichê. Inicie/finalize o atendimento ou chame novamente.',
        );
      }
    }

    const hoje = this._hoje(agora);
    if (this.state.ultimoTipoData !== hoje) {
      this.state.ultimoTipo = null;
      this.state.ultimoTipoData = hoje;
    }

    const disponiveis = { SP: 0, SE: 0, SG: 0 };
    for (const t of this.state.tickets) {
      if (t.estado === ESTADOS.AGUARDANDO && t.data === hoje) disponiveis[t.tipo] += 1;
    }
    const tipo = escolherProximoTipo(this.state.ultimoTipo, disponiveis);
    if (!tipo) {
      this.store.salvar();
      return null; // fila vazia
    }

    const ticket = this.state.tickets
      .filter((t) => t.estado === ESTADOS.AGUARDANDO && t.data === hoje && t.tipo === tipo)
      .sort((a, b) => a.sequencia - b.sequencia)[0];

    this._registrarChamada(ticket, { login, guiche }, agora);
    this._mudarEstado(ticket, ESTADOS.CHAMADA, agora);
    this.state.ultimoTipo = tipo;
    this.store.salvar();
    return ticket;
  }

  _registrarChamada(ticket, { login, guiche }, agora) {
    this.state.contadorChamadas = (this.state.contadorChamadas ?? 0) + 1;
    ticket.atendente = login;
    ticket.guiche = guiche;
    ticket.chamadas.push({ em: agora.toISOString(), atendente: login, guiche, ordem: this.state.contadorChamadas });
  }

  chamarNovamente({ login, guiche }) {
    const agora = this.agora();
    const ticket = this._exigirAtivo(guiche);
    if (ticket.estado === ESTADOS.CHAMADA_NOVAMENTE) {
      throw erros.transicaoInvalida('A senha já foi chamada duas vezes. Inicie o atendimento ou chame a próxima.');
    }
    if (ticket.estado !== ESTADOS.CHAMADA) {
      throw erros.transicaoInvalida('A senha atual já está em atendimento.');
    }
    this._registrarChamada(ticket, { login, guiche }, agora);
    this._mudarEstado(ticket, ESTADOS.CHAMADA_NOVAMENTE, agora);
    this.store.salvar();
    return ticket;
  }

  iniciarAtendimento({ guiche }) {
    const agora = this.agora();
    const ticket = this._exigirAtivo(guiche);
    if (ticket.estado === ESTADOS.EM_ATENDIMENTO) {
      throw erros.transicaoInvalida('O atendimento desta senha já foi iniciado.');
    }
    this._mudarEstado(ticket, ESTADOS.EM_ATENDIMENTO, agora);
    ticket.inicioEm = agora.toISOString();
    this.store.salvar();
    return ticket;
  }

  finalizarAtendimento({ guiche }) {
    const agora = this.agora();
    const ticket = this._exigirAtivo(guiche);
    if (ticket.estado !== ESTADOS.EM_ATENDIMENTO) {
      throw erros.transicaoInvalida('Só é possível finalizar um atendimento que foi iniciado.');
    }
    this._mudarEstado(ticket, ESTADOS.ATENDIDA, agora);
    ticket.fimEm = agora.toISOString();
    ticket.encerradaEm = ticket.fimEm;
    this.store.salvar();
    return ticket;
  }

  // Marca como não compareceu após a segunda chamada, sem chamar a próxima.
  abandonar({ guiche }) {
    const agora = this.agora();
    const ticket = this._exigirAtivo(guiche);
    if (ticket.estado !== ESTADOS.CHAMADA_NOVAMENTE) {
      throw erros.transicaoInvalida('A senha só pode ser abandonada após a segunda chamada.');
    }
    this._abandonar(ticket, agora);
    this.store.salvar();
    return ticket;
  }

  atual(guiche) {
    return this._ticketAtivo(guiche);
  }

  // ---------- consultas ----------

  /** Painel: as 5 últimas senhas chamadas (nunca mostra a próxima da fila). */
  painel() {
    const agora = this.agora();
    this.aplicarExpediente(agora);
    const hoje = this._hoje(agora);
    return this.state.tickets
      .filter((t) => t.data === hoje && t.chamadas.length > 0)
      .map((t) => ({ t, ultima: t.chamadas[t.chamadas.length - 1] }))
      .sort((a, b) => b.ultima.ordem - a.ultima.ordem)
      .slice(0, TAMANHO_PAINEL)
      .map(({ t, ultima }) => ({
        numero: t.numero,
        tipo: t.tipo,
        guiche: ultima.guiche,
        ultimaChamada: t.estado === ESTADOS.CHAMADA_NOVAMENTE,
        chamadaId: `${t.numero}#${t.chamadas.length}`,
        chamadaEm: ultima.em,
      }));
  }

  /** Resumo da fila de espera de hoje (visível apenas para usuários autenticados). */
  resumoFila() {
    const agora = this.agora();
    this.aplicarExpediente(agora);
    const hoje = this._hoje(agora);
    const aguardando = { SP: 0, SE: 0, SG: 0 };
    for (const t of this.state.tickets) {
      if (t.estado === ESTADOS.AGUARDANDO && t.data === hoje) aguardando[t.tipo] += 1;
    }
    return { aguardando, total: aguardando.SP + aguardando.SE + aguardando.SG };
  }

  /** Senhas (de qualquer estado) cuja data esteja dentro do prefixo informado (dia ou mês). */
  senhasDoPeriodo(prefixoData) {
    return this.state.tickets.filter((t) => t.data.startsWith(prefixoData));
  }
}
