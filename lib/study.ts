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

export function speak(text: string, lang: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text.replace(/\([^)]*\)/g, ''));
  u.lang = LANGS.find((l) => l.code === lang)?.bcp ?? lang;
  u.rate = 0.95;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

export function formatTime(ms: number): string {
  return (ms / 1000).toFixed(1) + ' s';
}

/** Строка CSV с полями в кавычках: «"to give up","сдаваться"». Иначе null. */
function quoted(line: string): string[] | null {
  if (!line.startsWith('"')) return null;
  const cells: string[] = [];
  let cur = '';
  let inside = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inside) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') inside = false;
      else cur += ch;
    } else if (ch === '"') inside = true;
    else if (ch === ',' || ch === ';' || ch === '\t') {
      cells.push(cur);
      cur = '';
    } else cur += ch;
  }
  cells.push(cur);
  return cells;
}

/** Разбор списка: «слово — перевод» построчно. skipped — строки, где перевода не нашлось. */
export function parseImportDetailed(text: string): { pairs: [string, string][]; skipped: number } {
  const pairs: [string, string][] = [];
  let skipped = 0;
  // Файлы из Excel начинаются с невидимой метки порядка байтов.
  for (const raw of text.replace(/^\uFEFF/, '').split(/\r?\n|\r/)) {
    const line = raw.trim();
    if (!line) continue;
    let term = '';
    let def = '';
    const cells = quoted(line);
    if (cells) {
      term = cells[0].trim();
      def = (cells[1] ?? '').trim();
    } else {
      const sep = ['\t', ' — ', ' – ', ' - ', ';', ',', '='].find((s) => line.includes(s));
      if (sep) {
        const i = line.indexOf(sep);
        term = line.slice(0, i).trim();
        def = line.slice(i + sep.length).trim();
        // Вторая колонка CSV тоже бывает в кавычках.
        if (/^".*"$/.test(def)) def = def.slice(1, -1).replace(/""/g, '"').trim();
      }
    }
    if (term && def) pairs.push([term, def]);
    else skipped++;
  }
  return { pairs, skipped };
}

export function parseImport(text: string): [string, string][] {
  return parseImportDetailed(text).pairs;
}
