// Funções de data/hora sempre no fuso configurado (padrão America/Sao_Paulo).

export function partesNoFuso(data, timeZone) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const p = Object.fromEntries(fmt.formatToParts(data).map((x) => [x.type, x.value]));
  const hora = Number(p.hour) % 24;
  return {
    ano: p.year,
    mes: p.month,
    dia: p.day,
    hora,
    minuto: Number(p.minute),
    dataChave: `${p.year}-${p.month}-${p.day}`, // YYYY-MM-DD
  };
}

// Prefixo YYMMDD usado na numeração da senha
export function prefixoNumeracao(data, timeZone) {
  const p = partesNoFuso(data, timeZone);
  return `${p.ano.slice(2)}${p.mes}${p.dia}`;
}

export function dentroDoExpediente(data, config) {
  const { hora } = partesNoFuso(data, config.timezone);
  return hora >= config.officeStartHour && hora < config.officeEndHour;
}

export const minutosEntre = (inicioISO, fimISO) => (new Date(fimISO) - new Date(inicioISO)) / 60000;
