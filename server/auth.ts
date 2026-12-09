import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';

export const COOKIE = 'rm_token';
const TOKEN_DAYS = 30;

/** JWT imza anahtarı: ortam değişkeninden, yoksa data/.secret dosyasından (ilk çalıştırmada üretilir). */
function loadSecret(): string {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  const file = path.resolve('data', '.secret');
  try {
    return fs.readFileSync(file, 'utf8').trim();
  } catch {
    const s = crypto.randomBytes(48).toString('hex');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, s, { mode: 0o600 });
    return s;
  }
}
const SECRET = loadSecret();

/** Şifreyi scrypt ile tuzlayıp özetler: "salt:hash" */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, 'hex');
  const b = crypto.scryptSync(password, salt, 64);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Oturumu başlatır. Web: httpOnly çerez. Mobil uygulama (X-Client-Type: mobile) çerez kullanamadığı için
 * token'ı yanıt gövdesinde alır ve cihazın güvenli deposunda saklar; sonra "Authorization: Bearer" ile gönderir.
 * Dönen değer yalnız mobil istemci için token, web için undefined.
 */
export function setSession(res: Response, userId: string, req?: Request): string | undefined {
  const token = jwt.sign({ sub: userId }, SECRET, { expiresIn: `${TOKEN_DAYS}d` });
  if (req?.get('x-client-type') === 'mobile') return token;
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.INSECURE_COOKIE !== '1',
    maxAge: TOKEN_DAYS * 86_400_000,
  });
  return undefined;
}

export function clearSession(res: Response) {
  res.clearCookie(COOKIE);
}

export interface AuthedRequest extends Request {
  userId: string;
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const bearer = req.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  // EventSource başlık gönderemeyen istemciler için ?token= de kabul edilir
  const token = bearer ?? req.cookies?.[COOKIE] ?? (typeof req.query.token === 'string' ? req.query.token : undefined);
  if (!token) return res.status(401).json({ error: 'Giriş yapmalısın.' });
  try {
    const payload = jwt.verify(token, SECRET) as { sub: string };
    (req as AuthedRequest).userId = payload.sub;
    next();
  } catch {
    clearSession(res);
    res.status(401).json({ error: 'Oturumun sona erdi, tekrar giriş yap.' });
  }
}
