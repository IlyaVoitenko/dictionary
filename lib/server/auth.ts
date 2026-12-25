import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { cookies } from 'next/headers';
import { db } from './db';

const COOKIE = 'ew_session';
const TTL = 30 * 24 * 60 * 60 * 1000;
const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export interface User {
  id: string;
  email: string;
}

export const json = (data: unknown, status = 200) => Response.json(data, { status });
/** Ошибка для клиента: `error` — код, текст по нему клиент берёт из своего словаря. */
export const fail = (status: number, error: string) => json({ error }, status);

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [, salt, hash] = stored.split('$');
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64');
  const actual = await scryptAsync(password, Buffer.from(salt, 'base64'), expected.length);
  return timingSafeEqual(actual, expected);
}

const sha = (s: string) => createHash('sha256').update(s).digest('hex');

/** В базе лежит только хеш токена: утечка базы не даёт войти в чужие сессии. */
export async function startSession(userId: string) {
  const token = randomBytes(32).toString('base64url');
  const now = Date.now();
  await (await db()).batch(
    [
      { sql: 'DELETE FROM sessions WHERE expires_at < ?', args: [now] },
      {
        sql: 'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)',
        args: [sha(token), userId, now + TTL],
      },
    ],
    'write',
  );
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: TTL / 1000,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    await (await db()).execute({ sql: 'DELETE FROM sessions WHERE token_hash = ?', args: [sha(token)] });
  }
  jar.delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const res = await (await db()).execute({
    sql: `SELECT u.id AS id, u.email AS email, s.expires_at AS expires
          FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`,
    args: [sha(token)],
  });
  const row = res.rows[0];
  if (!row || Number(row.expires) < Date.now()) return null;
  return { id: String(row.id), email: String(row.email) };
}

/**
 * Кто может регистрироваться (переменная SIGNUP_MODE):
 * open — все (по умолчанию), first — только первый аккаунт, closed — никто.
 */
export async function signupOpen(): Promise<boolean> {
  const mode = process.env.SIGNUP_MODE ?? 'open';
  if (mode === 'closed') return false;
  if (mode !== 'first') return true;
  const res = await (await db()).execute('SELECT COUNT(*) AS n FROM users');
  return Number(res.rows[0].n) === 0;
}

/** Защита от запросов с чужих сайтов: Origin должен совпадать с нашим хостом. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.get('host');
  } catch {
    return false;
  }
}

export const clientIp = (req: Request) =>
  req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';

/**
 * Ограничитель попыток. Счётчик хранится в базе, поэтому работает и тогда,
 * когда запросы обслуживают разные экземпляры сервера.
 */
export async function limited(key: string, max: number, windowMs: number): Promise<boolean> {
  const now = Date.now();
  const res = await (await db()).execute({
    sql: `INSERT INTO limits (key, n, reset) VALUES (?, 1, ?)
          ON CONFLICT(key) DO UPDATE SET
            n = CASE WHEN reset < ? THEN 1 ELSE n + 1 END,
            reset = CASE WHEN reset < ? THEN ? ELSE reset END
          RETURNING n`,
    args: [key.slice(0, 400), now + windowMs, now, now, now + windowMs],
  });
  if (Math.random() < 0.02) {
    await (await db()).execute({ sql: 'DELETE FROM limits WHERE reset < ?', args: [now] });
  }
  return Number(res.rows[0].n) > max;
}

/** Возвращает нормализованные данные или текст ошибки. */
export function parseCredentials(body: unknown): { email: string; password: string } | string {
  const b = body as { email?: unknown; password?: unknown } | null;
  if (!b || typeof b.email !== 'string' || typeof b.password !== 'string') {
    return 'credentials_required';
  }
  const email = b.email.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'invalid_email';
  }
  if (b.password.length < 8) return 'password_too_short';
  if (b.password.length > 200) return 'password_too_long';
  return { email, password: b.password };
}
