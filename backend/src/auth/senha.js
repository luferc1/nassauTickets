import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

// Hash de senha com scrypt (nativo do Node, sem dependências). Formato: salt:hash (hex)
export function hashSenha(senha) {
  const salt = randomBytes(16);
  const hash = scryptSync(senha, salt, 64);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

export function verificarSenha(senha, armazenado) {
  const [saltHex, hashHex] = String(armazenado).split(':');
  if (!saltHex || !hashHex) return false;
  const esperado = Buffer.from(hashHex, 'hex');
  const calculado = scryptSync(senha, Buffer.from(saltHex, 'hex'), esperado.length);
  return timingSafeEqual(esperado, calculado);
}
