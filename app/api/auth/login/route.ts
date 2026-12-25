import {
  clientIp,
  fail,
  hashPassword,
  json,
  limited,
  sameOrigin,
  startSession,
  verifyPassword,
} from '@/lib/server/auth';
import { db } from '@/lib/server/db';

const WRONG = 'Неверная почта или пароль.';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, 'Запрос отклонён.');
  const body = (await req.json().catch(() => null)) as { email?: unknown; password?: unknown } | null;
  if (!body || typeof body.email !== 'string' || typeof body.password !== 'string') {
    return fail(400, 'Укажите почту и пароль.');
  }
  const email = body.email.trim().toLowerCase().slice(0, 254);
  const password = body.password.slice(0, 200);
  // Два счётчика: по адресу почты (подбор пароля к аккаунту) и по IP (перебор адресов).
  const tooMany =
    (await limited(`login:${email}`, 15, 15 * 60 * 1000)) ||
    (await limited(`login-ip:${clientIp(req)}`, 60, 15 * 60 * 1000));
  if (tooMany) return fail(429, 'Слишком много попыток. Попробуйте через 15 минут.');

  const res = await (await db()).execute({
    sql: 'SELECT id, pass FROM users WHERE email = ?',
    args: [email],
  });
  const row = res.rows[0];
  if (!row) {
    // Тратим столько же времени, сколько на проверку, чтобы не выдавать, есть ли такой адрес.
    await hashPassword(password);
    return fail(401, WRONG);
  }
  if (!(await verifyPassword(password, String(row.pass)))) return fail(401, WRONG);

  await startSession(String(row.id));
  return json({ user: { id: String(row.id), email } });
}
