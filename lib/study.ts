import type { CardProgress, Item, Side, StudySet } from './types';
import { LANGS } from './types';

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[.,!?;:"'`’«»\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Ответ засчитывается, если совпал целиком или с одним из вариантов через запятую / точку с запятой / слэш. */
export function isCorrect(input: string, answer: string): boolean {
  const n = normalize(input);
  if (!n) return false;
  const variants = [answer, ...answer.split(/[;,/]/)].map(normalize).filter(Boolean);
  return variants.includes(n);
}

export function toItems(set: StudySet): Item[] {
  return set.cards.map((c) => ({
    id: c.id,
    term: c.term,
    def: c.def,
    termLang: set.termLang,
    defLang: set.defLang,
  }));
}

/** Неправильные варианты для вопроса с выбором. */
export function distractors(item: Item, pool: Item[], side: Side, n = 3): string[] {
  const own = normalize(item[side]);
  const seen = new Set<string>([own]);
  const out: string[] = [];
  for (const other of shuffle(pool)) {
    const key = normalize(other[side]);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(other[side]);
    if (out.length === n) break;
  }
  return out;
}

export type Status = 'new' | 'learning' | 'mastered';

export function statusOf(p?: CardProgress): Status {
  if (!p) return 'new';
  return p.box >= 4 ? 'mastered' : 'learning';
}

export const STATUS_LABEL: Record<Status, string> = {
  new: 'Новые',
  learning: 'Изучаю',
  mastered: 'Выучено',
};

export function speak(text: string, lang: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text.replace(/\([^)]*\)/g, ''));
  u.lang = LANGS.find((l) => l.code === lang)?.bcp ?? lang;
  u.rate = 0.95;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

export function formatTime(ms: number): string {
  return (ms / 1000).toFixed(1) + ' с';
}

/** Разбор вставленного списка: «слово — перевод» построчно. */
export function parseImport(text: string): [string, string][] {
  const out: [string, string][] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const sep = ['\t', ' — ', ' – ', ' - ', ';', ',', '='].find((s) => line.includes(s));
    if (!sep) continue;
    const i = line.indexOf(sep);
    const term = line.slice(0, i).trim();
    const def = line.slice(i + sep.length).trim();
    if (term && def) out.push([term, def]);
  }
  return out;
}
