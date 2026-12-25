import {
  currentUser,
  endSession,
  fail,
  json,
  limited,
  sameOrigin,
  verifyPassword,
} from '@/lib/server/auth';
import { db } from '@/lib/server/db';

/** Удаление аккаунта вместе с данными на сервере; требует пароль. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, 'Запрос отклонён.');
  const user = await currentUser();
  if (!user) return fail(401, 'Сначала войдите в аккаунт.');
  if (await limited(`del:${user.id}`, 10, 15 * 60 * 1000)) {
    return fail(429, 'Слишком много попыток. Попробуйте позже.');
  }
  const body = (await req.json().catch(() => null)) as { password?: unknown } | null;
  const d = await db();
  const row = (await d.execute({ sql: 'SELECT pass FROM users WHERE id = ?', args: [user.id] })).rows[0];
  if (!row || typeof body?.password !== 'string' || !(await verifyPassword(body.password, String(row.pass)))) {
    return fail(403, 'Неверный пароль.');
  }
  await endSession();
  await d.batch(
    [
      { sql: 'DELETE FROM docs WHERE user_id = ?', args: [user.id] },
      { sql: 'DELETE FROM shares WHERE user_id = ?', args: [user.id] },
      { sql: 'DELETE FROM sessions WHERE user_id = ?', args: [user.id] },
      { sql: 'DELETE FROM users WHERE id = ?', args: [user.id] },
    ],
    'write',
  );
  return json({ ok: true });
}
