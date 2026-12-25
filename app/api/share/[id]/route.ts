import { clientIp, fail, json, limited } from '@/lib/server/auth';
import { db } from '@/lib/server/db';

/** Набор по ссылке. Открыт всем, у кого есть ссылка; вход не нужен. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (await limited(`shared:${clientIp(req)}`, 120, 10 * 60 * 1000)) {
    return fail(429, 'Слишком много запросов. Попробуйте позже.');
  }
  if (!/^[\w-]{8,40}$/.test(id)) return fail(404, 'Ссылка не найдена.');
  const row = (await (await db()).execute({ sql: 'SELECT data FROM shares WHERE id = ?', args: [id] })).rows[0];
  if (!row) return fail(404, 'Ссылка не найдена или доступ по ней закрыт.');
  return json({ set: JSON.parse(String(row.data)) });
}
