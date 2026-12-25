import { randomBytes } from 'node:crypto';
import { sanitizeDoc } from '@/lib/merge';
import { currentUser, fail, json, limited, sameOrigin } from '@/lib/server/auth';
import { db } from '@/lib/server/db';

const MAX_BYTES = 1024 * 1024;
const MAX_SHARES = 500;

/** Есть ли у набора ссылка: { id } или { id: null }. */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user) return fail(401, 'Сначала войдите в аккаунт.');
  const setId = new URL(req.url).searchParams.get('set') ?? '';
  const row = (
    await (await db()).execute({
      sql: 'SELECT id, updated_at FROM shares WHERE user_id = ? AND set_id = ?',
      args: [user.id, setId],
    })
  ).rows[0];
  return json({ id: row ? String(row.id) : null, updatedAt: row ? Number(row.updated_at) : null });
}

/** Создаёт ссылку на набор или обновляет копию, которая по ней открывается. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, 'Запрос отклонён.');
  const user = await currentUser();
  if (!user) return fail(401, 'Сначала войдите в аккаунт.');
  if (await limited(`share:${user.id}`, 60, 15 * 60 * 1000)) {
    return fail(429, 'Слишком много запросов. Попробуйте позже.');
  }
  const text = await req.text();
  if (text.length > MAX_BYTES) return fail(413, 'Набор слишком большой для ссылки.');
  let set;
  try {
    set = sanitizeDoc({ sets: [JSON.parse(text).set] })?.sets[0];
  } catch {
    set = undefined;
  }
  if (!set || !set.title.trim() || set.cards.length === 0) return fail(400, 'Некорректный набор.');

  // По ссылке уходит только содержание: без звёздочек, папки и прогресса владельца.
  const data = JSON.stringify({
    title: set.title,
    description: set.description,
    termLang: set.termLang,
    defLang: set.defLang,
    cards: set.cards.map((c) => ({ term: c.term, def: c.def, ...(c.image ? { image: c.image } : {}) })),
  });

  const d = await db();
  const existing = (
    await d.execute({ sql: 'SELECT id FROM shares WHERE user_id = ? AND set_id = ?', args: [user.id, set.id] })
  ).rows[0];
  const now = Date.now();
  if (existing) {
    await d.execute({
      sql: 'UPDATE shares SET data = ?, updated_at = ? WHERE id = ?',
      args: [data, now, String(existing.id)],
    });
    return json({ id: String(existing.id), updatedAt: now });
  }
  const count = (await d.execute({ sql: 'SELECT COUNT(*) AS n FROM shares WHERE user_id = ?', args: [user.id] }))
    .rows[0];
  if (Number(count?.n ?? 0) >= MAX_SHARES) return fail(400, 'Слишком много ссылок. Закройте ненужные.');
  const id = randomBytes(12).toString('base64url');
  await d.execute({
    sql: 'INSERT INTO shares (id, user_id, set_id, data, updated_at) VALUES (?, ?, ?, ?, ?)',
    args: [id, user.id, set.id, data, now],
  });
  return json({ id, updatedAt: now });
}

/** Закрывает доступ по ссылке. */
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return fail(403, 'Запрос отклонён.');
  const user = await currentUser();
  if (!user) return fail(401, 'Сначала войдите в аккаунт.');
  const setId = new URL(req.url).searchParams.get('set') ?? '';
  await (await db()).execute({
    sql: 'DELETE FROM shares WHERE user_id = ? AND set_id = ?',
    args: [user.id, setId],
  });
  return json({ ok: true });
}
