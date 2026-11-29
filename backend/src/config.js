import { randomBytes } from 'node:crypto';

const bool = (v, def) => (v === undefined ? def : ['1', 'true', 'sim'].includes(String(v).toLowerCase()));

export function loadConfig(env = process.env) {
  return {
    port: Number(env.PORT) || 3001,
    timezone: env.TZ || 'America/Sao_Paulo',
    enforceOfficeHours: bool(env.ENFORCE_OFFICE_HOURS, false),
    officeStartHour: 7,
    officeEndHour: 17,
    guiches: Number(env.GUICHES) || 4,
    authSecret: env.AUTH_SECRET || randomBytes(32).toString('hex'),
    tokenTtlSeconds: 8 * 60 * 60,
    seedGestorSenha: env.SEED_GESTOR_SENHA || 'gestor123',
    seedAtendenteSenha: env.SEED_ATENDENTE_SENHA || 'atendente123',
    dataFile: env.DATA_FILE || null,
  };
}
