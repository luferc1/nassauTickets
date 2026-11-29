// Simula um dia de expediente (07h-17h) para validar as regras e medir o desempenho.
// Uso: npm run simular [-- --guiches 3 --semente 42]
import { loadConfig } from '../src/config.js';
import { AtendimentoService } from '../src/domain/atendimentoService.js';
import { TAXA_NAO_ATENDIDAS } from '../src/domain/constants.js';
import { gerarDesempenho, gerarRelatorio } from '../src/domain/relatorios.js';
import { MemoryStore } from '../src/store/memoryStore.js';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, arr) => (a.startsWith('--') ? [...acc, [a.slice(2), arr[i + 1]]] : acc), []),
);
const GUICHES = Number(args.guiches) || 4;
let seed = Number(args.semente) || 42;

// Gerador pseudoaleatório determinístico (mulberry32) para resultados reproduzíveis
function rnd() {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const uniforme = (centro, delta) => centro + (rnd() * 2 - 1) * delta;

// Tempo de atendimento conforme a especificação (em minutos)
function duracao(tipo) {
  if (tipo === 'SP') return uniforme(15, 5);
  if (tipo === 'SG') return uniforme(5, 3);
  return rnd() < 0.95 ? 1 : 5; // SE
}
function sorteiaTipo() {
  const r = rnd();
  return r < 0.15 ? 'SP' : r < 0.4 ? 'SE' : 'SG';
}

const inicio = new Date('2026-11-30T07:00:00-03:00').getTime();
let agora = inicio;
const config = loadConfig({ TZ: 'America/Sao_Paulo', ENFORCE_OFFICE_HOURS: 'true' });
const servico = new AtendimentoService({ store: new MemoryStore(), config, agora: () => new Date(agora) });

const guiches = Array.from({ length: GUICHES }, (_, i) => ({
  numero: i + 1,
  login: `atendente${i + 1}`,
  livreEm: inicio,
  fase: 'livre', // livre | chamada | atendendo
  fimEm: 0,
  vaiFaltar: false,
}));

for (let minuto = 0; minuto < 600; minuto++) {
  agora = inicio + minuto * 60000;
  // Chegada de clientes (~0,3 senha por minuto, com pico no meio da manhã)
  const taxa = minuto > 120 && minuto < 300 ? 0.45 : 0.25;
  for (let k = 0; k < (rnd() < taxa % 1 ? Math.ceil(taxa) : Math.floor(taxa)); k++) servico.emitir(sorteiaTipo());

  for (const g of guiches) {
    const ctx = { login: g.login, guiche: g.numero };
    if (g.fase === 'livre') {
      const t = servico.chamarProxima(ctx);
      if (t) {
        g.fase = 'chamada';
        g.vaiFaltar = rnd() < TAXA_NAO_ATENDIDAS;
        g.tipo = t.tipo;
        g.fimEm = agora + 60000; // cliente tem 1 minuto para comparecer
      }
    } else if (g.fase === 'chamada' && agora >= g.fimEm) {
      if (g.vaiFaltar) {
        const t = servico.atual(g.numero);
        if (t.estado === 'CHAMADA') {
          servico.chamarNovamente(ctx);
          g.fimEm = agora + 60000;
        } else {
          servico.abandonar(ctx);
          g.fase = 'livre';
        }
      } else {
        servico.iniciarAtendimento(ctx);
        g.fase = 'atendendo';
        g.fimEm = agora + duracao(g.tipo) * 60000;
      }
    } else if (g.fase === 'atendendo' && agora >= g.fimEm) {
      servico.finalizarAtendimento(ctx);
      g.fase = 'livre';
    }
  }
}
// Fim do expediente: conclui atendimentos em curso e descarta o restante
agora = inicio + 601 * 60000;
for (const g of guiches) {
  const t = servico.atual(g.numero);
  if (t?.estado === 'EM_ATENDIMENTO') servico.finalizarAtendimento({ login: g.login, guiche: g.numero });
}
servico.aplicarExpediente();

const senhas = servico.senhasDoPeriodo('2026-11-30');
const rel = gerarRelatorio(senhas, { tipo: 'diario', referencia: '2026-11-30' });
const des = gerarDesempenho(senhas);
console.log(`Simulação com ${GUICHES} guichês`);
console.log('Totais:', rel.totais);
console.log('Por tipo:', rel.porTipo);
console.log('TM (min) real x referência:', rel.tempoMedio, rel.tempoMedioReferencia);
console.log('Desempenho:', { ...des, porTipo: undefined, porGuiche: undefined });
console.log('TM por tipo:', des.porTipo);
console.log('Atendimentos por guichê:', des.porGuiche);
