import type { Card, CardProgress, Folder, StudySet } from './types';

/** Всё, что синхронизируется между устройствами. */
export interface Doc {
  sets: StudySet[];
  folders: Folder[];
  progress: Record<string, CardProgress>;
  streak: { last: string; count: number; at: number; best: number };
  /** Лучшее время в «Подборе» по наборам (меньше — лучше). */
  best: Record<string, number>;
  /** Рекорды игр на очки, ключ «игра:набор» (больше — лучше). */
  scores: Record<string, number>;
  /** «Надгробия»: id удалённого набора, папки или сброшенной карточки → время удаления. */
  deleted: Record<string, number>;
}

export const emptyDoc = (): Doc => ({
  sets: [],
  folders: [],
  progress: {},
  streak: { last: '', count: 0, at: 0, best: 0 },
  best: {},
  scores: {},
  deleted: {},
});

/**
 * Объединяет два состояния по отдельным записям: у набора и папки побеждает более
 * поздняя правка, у карточки — более поздний ответ, удаление сильнее старых правок.
 * Порядок аргументов не важен, повторное слияние ничего не меняет.
 */
export function mergeDocs(a: Doc, b: Doc): Doc {
  const deleted: Record<string, number> = { ...a.deleted };
  for (const [id, t] of Object.entries(b.deleted)) deleted[id] = Math.max(deleted[id] ?? 0, t);
  const alive = (id: string, t: number) => !(id in deleted) || deleted[id] < t;

  const sets = new Map<string, StudySet>();
  for (const s of [...a.sets, ...b.sets]) {
    const cur = sets.get(s.id);
    if (!cur || s.updatedAt > cur.updatedAt) sets.set(s.id, s);
  }
  const outSets = [...sets.values()]
    .filter((s) => alive(s.id, s.updatedAt))
    .sort((x, y) => y.createdAt - x.createdAt || x.id.localeCompare(y.id));

  const folders = new Map<string, Folder>();
  for (const f of [...a.folders, ...b.folders]) {
    const cur = folders.get(f.id);
    if (!cur || f.updatedAt > cur.updatedAt) folders.set(f.id, f);
  }
  const outFolders = [...folders.values()].filter((f) => alive(f.id, f.updatedAt));
  const folderIds = new Set(outFolders.map((f) => f.id));

  const cardIds = new Set(outSets.flatMap((s) => s.cards.map((c) => c.id)));
  const progress: Record<string, CardProgress> = {};
  for (const src of [a.progress, b.progress]) {
    for (const [id, p] of Object.entries(src)) {
      if (!cardIds.has(id) || !alive(id, p.last)) continue;
      if (!progress[id] || p.last > progress[id].last) progress[id] = p;
    }
  }

  const setIds = new Set(outSets.map((s) => s.id));
  const best: Record<string, number> = {};
  for (const src of [a.best, b.best]) {
    for (const [id, ms] of Object.entries(src)) {
      if (setIds.has(id)) best[id] = best[id] ? Math.min(best[id], ms) : ms;
    }
  }

  const scores: Record<string, number> = {};
  for (const src of [a.scores, b.scores]) {
    for (const [key, n] of Object.entries(src)) {
      if (setIds.has(key.slice(key.indexOf(':') + 1))) scores[key] = Math.max(scores[key] ?? 0, n);
    }
  }
  const streak = b.streak.at > a.streak.at ? b.streak : a.streak;

  return {
    sets: outSets.map((s) =>
      s.folderId && !folderIds.has(s.folderId) ? { ...s, folderId: null } : s,
    ),
    folders: outFolders,
    progress,
    streak: { ...streak, best: Math.max(a.streak.best, b.streak.best) },
    best,
    scores,
    deleted,
  };
}

// ---------- проверка входящих данных ----------

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);
const hasId = (v: unknown): v is Record<string, unknown> =>
  isObj(v) && typeof v.id === 'string' && v.id.length > 0 && v.id.length <= 100;
const entries = (v: unknown, max: number) =>
  isObj(v)
    ? Object.entries(v)
        .filter(([k]) => k.length <= 100)
        .slice(0, max)
    : [];

/** Приводит произвольный JSON к Doc: лишнее отбрасывается, размеры ограничены. */
export function sanitizeDoc(x: unknown): Doc | null {
  if (!isObj(x) || !Array.isArray(x.sets)) return null;

  const sets: StudySet[] = x.sets
    .filter(hasId)
    .slice(0, 2000)
    .map((s) => ({
      id: s.id as string,
      title: str(s.title, 300),
      description: str(s.description, 1000),
      termLang: str(s.termLang, 12) || 'en',
      defLang: str(s.defLang, 12) || 'ru',
      cards: (Array.isArray(s.cards) ? s.cards : [])
        .filter(hasId)
        .slice(0, 5000)
        .map((c): Card => {
          const card: Card = { id: c.id as string, term: str(c.term), def: str(c.def) };
          if (c.starred === true) card.starred = true;
          if (typeof c.image === 'string' && /^https:\/\/\S+$/.test(c.image) && c.image.length <= 500) {
            card.image = c.image;
          }
          const example = str(c.example, 500).trim();
          if (example) card.example = example;
          return card;
        }),
      folderId: typeof s.folderId === 'string' ? s.folderId.slice(0, 100) : null,
      ...(typeof s.source === 'string' ? { source: s.source.slice(0, 100) } : {}),
      createdAt: num(s.createdAt),
      updatedAt: num(s.updatedAt),
    }));

  const folders: Folder[] = (Array.isArray(x.folders) ? x.folders : [])
    .filter(hasId)
    .slice(0, 500)
    .map((f) => ({ id: f.id as string, name: str(f.name, 200), updatedAt: num(f.updatedAt) }));

  const progress = Object.fromEntries(
    entries(x.progress, 500_000)
      .filter(([, p]) => isObj(p))
      .map(([id, raw]) => {
        const p = raw as Record<string, unknown>;
        return [
          id,
          {
            box: Math.min(5, Math.floor(num(p.box))),
            due: num(p.due),
            correct: num(p.correct),
            wrong: num(p.wrong),
            last: num(p.last),
            ...(num(p.first) > 0 ? { first: num(p.first) } : {}),
          },
        ];
      }),
  );

  const numbers = (v: unknown, max: number) =>
    Object.fromEntries(
      entries(v, max)
        .map(([k, n]) => [k, num(n)] as const)
        .filter(([, n]) => n > 0),
    );

  const st = isObj(x.streak) ? x.streak : {};
  return {
    sets,
    folders,
    progress,
    streak: {
      last: str(st.last, 20),
      count: Math.floor(num(st.count)),
      at: num(st.at),
      best: Math.floor(num(st.best)),
    },
    best: numbers(x.best, 5000),
    scores: numbers(x.scores, 20000),
    deleted: numbers(x.deleted, 500_000),
  };
}
