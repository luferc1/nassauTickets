import { loadConfig } from '../src/config.js';
import { AtendimentoService } from '../src/domain/atendimentoService.js';
import { MemoryStore } from '../src/store/memoryStore.js';

/** Relógio controlável para testes. Padrão: 29/11/2026 10:00 em São Paulo (UTC-3). */
export function criarRelogio(inicioISO = '2026-11-29T10:00:00-03:00') {
  let t = new Date(inicioISO).getTime();
  const agora = () => new Date(t);
  agora.avancarMinutos = (min) => {
    t += min * 60000;
  };
  agora.definir = (iso) => {
    t = new Date(iso).getTime();
  };
  return agora;
}

export function criarServico(env = {}, relogio = criarRelogio()) {
  const config = loadConfig({ TZ: 'America/Sao_Paulo', AUTH_SECRET: 'segredo-de-teste', ...env });
  const store = new MemoryStore();
  const servico = new AtendimentoService({ store, config, agora: relogio });
  return { servico, store, config, relogio };
}
