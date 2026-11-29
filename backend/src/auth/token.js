import { createHmac, timingSafeEqual } from 'node:crypto';

const b64 = (buf) => Buffer.from(buf).toString('base64url');

// Token assinado (HMAC-SHA256): base64url(payload).base64url(assinatura)
export function assinarToken(payload, secret, ttlSeconds, agora = Date.now()) {
  const corpo = { ...payload, exp: Math.floor(agora / 1000) + ttlSeconds };
  const dados = b64(JSON.stringify(corpo));
  const assinatura = createHmac('sha256', secret).update(dados).digest();
  return `${dados}.${b64(assinatura)}`;
}

export function verificarToken(token, secret, agora = Date.now()) {
  if (typeof token !== 'string') return null;
  const [dados, assinatura] = token.split('.');
  if (!dados || !assinatura) return null;
  const esperado = createHmac('sha256', secret).update(dados).digest();
  const recebido = Buffer.from(assinatura, 'base64url');
  if (recebido.length !== esperado.length || !timingSafeEqual(recebido, esperado)) return null;
  try {
    const payload = JSON.parse(Buffer.from(dados, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Math.floor(agora / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}
