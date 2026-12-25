import { emptyDoc, mergeDocs, sanitizeDoc } from '@/lib/merge';
import { currentUser, fail, json, sameOrigin } from '@/lib/server/auth';
import { db } from '@/lib/server/db';

const MAX_BYTES = 8 * 1024 * 1024;

/**
 * Клиент присылает своё состояние, сервер объединяет его с сохранённым
 * и возвращает результат — так изменения с разных устройств не затирают друг друга.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, 'Запрос отклонён.');
  const user = await currentUser();
  if (!user) return fail(401, 'Сессия истекла. Войдите снова.');

  if (Number(req.headers.get('content-length') ?? 0) > MAX_BYTES) {
    return fail(413, 'Слишком много данных.');
  }
  const text = await req.text();
  if (text.length > MAX_BYTES) return fail(413, 'Слишком много данных.');
  let incoming;
  try {
    incoming = sanitizeDoc(JSON.parse(text));
  } catch {
    incoming = null;
  }
  if (!incoming) return fail(400, 'Некорректные данные.');

  // Чтение и запись идут одной транзакцией, чтобы два устройства не затёрли друг друга.
  const tx = await (await db()).transaction('write');
  try {
    const row = (await tx.execute({ sql: 'SELECT data FROM docs WHERE user_id = ?', args: [user.id] }))
      .rows[0];
    const stored = (row && sanitizeDoc(JSON.parse(String(row.data)))) || emptyDoc();
    const merged = mergeDocs(stored, incoming);
    await tx.execute({
      sql: `INSERT INTO docs (user_id, data, updated_at) VALUES (?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
      args: [user.id, JSON.stringify(merged), Date.now()],
    });
    await tx.commit();
    return json({ doc: merged });
  } catch (e) {
    await tx.rollback().catch(() => {});
    throw e;
  } finally {
    tx.close();
  }
}
