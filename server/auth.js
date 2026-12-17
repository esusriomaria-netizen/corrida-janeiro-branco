// Login único do administrador com token assinado (HMAC).
// Não guarda sessão no servidor: vários computadores podem usar o mesmo login ao mesmo tempo.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const SEGREDO = process.env.ADMIN_SECRET || randomBytes(32).toString('hex');
const VALIDADE_MS = 12 * 60 * 60 * 1000; // 12 horas

const b64 = (s) => Buffer.from(s).toString('base64url');
const assinar = (dados) => createHmac('sha256', SEGREDO).update(dados).digest('base64url');

function iguais(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export function credenciaisConfiguradas() {
  return Boolean(process.env.ADMIN_USER && process.env.ADMIN_PASS);
}

export function conferirLogin(usuario, senha) {
  if (!credenciaisConfiguradas()) return false;
  // avalia os dois para não revelar qual está errado pelo tempo de resposta
  const okU = iguais(usuario, process.env.ADMIN_USER);
  const okS = iguais(senha, process.env.ADMIN_PASS);
  return okU && okS;
}

export function gerarToken() {
  const payload = b64(JSON.stringify({ u: process.env.ADMIN_USER, exp: Date.now() + VALIDADE_MS }));
  return `${payload}.${assinar(payload)}`;
}

export function exigirAdmin(req, res, next) {
  const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const [payload, assinatura] = token.split('.');
  if (payload && assinatura && iguais(assinatura, assinar(payload))) {
    try {
      const { exp } = JSON.parse(Buffer.from(payload, 'base64url').toString());
      if (exp > Date.now()) return next();
    } catch {
      /* token malformado */
    }
  }
  res.status(401).json({ erro: 'Sessão expirada. Faça login novamente.' });
}

// Limite simples de tentativas de login por IP
const tentativas = new Map();
export function limitarLogin(req, res, next) {
  const agora = Date.now();
  const t = tentativas.get(req.ip) || { n: 0, desde: agora };
  if (agora - t.desde > 15 * 60 * 1000) Object.assign(t, { n: 0, desde: agora });
  if (t.n >= 10) return res.status(429).json({ erro: 'Muitas tentativas. Aguarde 15 minutos.' });
  t.n++;
  tentativas.set(req.ip, t);
  next();
}
export const zerarTentativas = (ip) => tentativas.delete(ip);
