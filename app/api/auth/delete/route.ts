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
  if (!sameOrigin(req)) return fail(403, 'rejected');
  const user = await currentUser();
  if (!user) return fail(401, 'auth_required');
  if (await limited(`del:${user.id}`, 10, 15 * 60 * 1000)) {
    return fail(429, 'too_many_attempts');
  }
  const body = (await req.json().catch(() => null)) as { password?: unknown } | null;
  const d = await db();
  const row = (await d.execute({ sql: 'SELECT pass FROM users WHERE id = ?', args: [user.id] })).rows[0];
  if (!row || typeof body?.password !== 'string' || !(await verifyPassword(body.password, String(row.pass)))) {
    return fail(403, 'wrong_password');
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
