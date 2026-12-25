import {
  currentUser,
  fail,
  hashPassword,
  json,
  limited,
  sameOrigin,
  startSession,
  verifyPassword,
} from '@/lib/server/auth';
import { db } from '@/lib/server/db';

/** Смена пароля: нужен текущий пароль. Все прежние сессии закрываются, эта выдаётся заново. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, 'Запрос отклонён.');
  const user = await currentUser();
  if (!user) return fail(401, 'Сначала войдите в аккаунт.');
  if (await limited(`pwd:${user.id}`, 10, 15 * 60 * 1000)) {
    return fail(429, 'Слишком много попыток. Попробуйте позже.');
  }
  const body = (await req.json().catch(() => null)) as { current?: unknown; next?: unknown } | null;
  if (typeof body?.current !== 'string' || typeof body?.next !== 'string') {
    return fail(400, 'Укажите текущий и новый пароль.');
  }
  if (body.next.length < 8) return fail(400, 'Новый пароль должен быть не короче 8 символов.');
  if (body.next.length > 200) return fail(400, 'Новый пароль слишком длинный.');

  const d = await db();
  const row = (await d.execute({ sql: 'SELECT pass FROM users WHERE id = ?', args: [user.id] })).rows[0];
  if (!row || !(await verifyPassword(body.current, String(row.pass)))) {
    return fail(403, 'Текущий пароль указан неверно.');
  }
  await d.batch(
    [
      { sql: 'UPDATE users SET pass = ? WHERE id = ?', args: [await hashPassword(body.next), user.id] },
      { sql: 'DELETE FROM sessions WHERE user_id = ?', args: [user.id] },
    ],
    'write',
  );
  await startSession(user.id);
  return json({ ok: true });
}
