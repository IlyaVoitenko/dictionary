import { clientIp, fail, json, limited } from '@/lib/server/auth';
import { db } from '@/lib/server/db';

/** Набор по ссылке. Открыт всем, у кого есть ссылка; вход не нужен. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (await limited(`shared:${clientIp(req)}`, 120, 10 * 60 * 1000)) {
    return fail(429, 'too_many_requests');
  }
  if (!/^[\w-]{8,40}$/.test(id)) return fail(404, 'share_not_found');
  const row = (await (await db()).execute({ sql: 'SELECT data FROM shares WHERE id = ?', args: [id] })).rows[0];
  if (!row) return fail(404, 'share_not_found');
  return json({ set: JSON.parse(String(row.data)) });
}
