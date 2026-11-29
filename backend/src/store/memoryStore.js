import { existsSync, readFileSync, renameSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

/**
 * Armazenamento em memória com persistência opcional em arquivo JSON.
 *
 * Todas as operações do serviço são síncronas dentro do mesmo processo Node, portanto cada
 * chamada de "chamar próxima senha" é atômica (ver docs/requirements/concorrencia.md).
 * Em um banco MySQL, o equivalente é uma transação com SELECT ... FOR UPDATE SKIP LOCKED
 * (ver docs/mer/schema.sql).
 */
export class MemoryStore {
  constructor({ dataFile = null } = {}) {
    this.dataFile = dataFile;
    this.state = {
      tickets: [], // todas as senhas
      sequencias: {}, // { 'YYYY-MM-DD': { SP: n, SG: n, SE: n } }
      ultimoTipo: null, // tipo da última senha chamada (para o ciclo SP -> SE|SG)
      ultimoTipoData: null, // dia em que ultimoTipo foi registrado
      usuarios: [],
    };
    this.guichesEmUso = new Map(); // guichê -> login (apenas em tempo de execução)
    this._carregar();
  }

  _carregar() {
    if (!this.dataFile || !existsSync(this.dataFile)) return;
    try {
      this.state = { ...this.state, ...JSON.parse(readFileSync(this.dataFile, 'utf8')) };
    } catch (err) {
      console.error('[store] não foi possível ler DATA_FILE, iniciando vazio:', err.message);
    }
  }

  salvar() {
    if (!this.dataFile) return;
    mkdirSync(dirname(this.dataFile), { recursive: true });
    const tmp = `${this.dataFile}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.state));
    renameSync(tmp, this.dataFile); // gravação atômica
  }
}
