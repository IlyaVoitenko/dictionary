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

/** Служебные слова в начале не должны мешать: «to give up» и «give up» — один ответ. */
const bare = (s: string) => normalize(s).replace(/^(?:to|a|an|the) (?=\S)/, '');

/**
 * Ответ засчитывается, если совпал целиком или с любым одним вариантом
 * через запятую / точку с запятой / слэш. Скобки, регистр, знаки препинания
 * и начальные to / a / an / the не учитываются.
 */
export function isCorrect(input: string, answer: string): boolean {
  const n = bare(input);
  if (!n) return false;
  // Скобки убираем до деления: внутри них тоже бывают запятые.
  const plain = answer.replace(/\([^)]*\)/g, ' ');
  const variants = [plain, ...plain.split(/[;,/]/)].map(bare).filter(Boolean);
  return variants.includes(n);
}

/** Трудное слово: в нём ошибались хотя бы дважды, и оно ещё не выучено. */
export function isHard(p?: CardProgress): boolean {
  return !!p && p.wrong >= 2 && p.box < 4;
}

export function toItems(set: StudySet): Item[] {
  return set.cards.map((c) => ({
    id: c.id,
    term: c.term,
    def: c.def,
    termLang: set.termLang,
    defLang: set.defLang,
    ...(c.example ? { example: c.example } : {}),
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

export interface ImportTable {
  rows: string[][];
  cols: number;
  /** Похоже, что первая строка — заголовки колонок. */
  header: boolean;
}

function csvRows(text: string, delim: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let inside = false;
  const endRow = () => {
    row.push(cur.trim());
    cur = '';
    if (row.some((c) => c)) rows.push(row);
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inside) {
      if (ch === '"' && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') inside = false;
      else cur += ch;
    } else if (ch === '"' && !cur.trim()) inside = true;
    else if (ch === delim) {
      row.push(cur.trim());
      cur = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      endRow();
    } else cur += ch;
  }
  endRow();
  return rows;
}

const looksLikeData = (c: string) => /^\d[\d.,:/\- ]*$/.test(c);

/**
 * Таблица из трёх и более колонок (выгрузка из Excel или Google Таблиц): из неё
 * нужно выбрать колонки со словом и переводом. Обычный список в две колонки — null.
 */
export function parseTable(text: string): ImportTable | null {
  const clean = text.replace(/^\uFEFF/, '');
  // Список «слово — перевод» с запятыми внутри фраз — не таблица.
  const lines = clean.split(/\r?\n|\r/).filter((l) => l.trim());
  const dashed = lines.filter((l) => /\s[—–-]\s/.test(l)).length;
  if (dashed > lines.length / 2) return null;
  let best: string[][] | null = null;
  let bestCols = 0;
  for (const delim of ['\t', ';', ',']) {
    const rows = csvRows(clean, delim);
    if (rows.length < 2) continue;
    const counts = new Map<number, number>();
    for (const r of rows) counts.set(r.length, (counts.get(r.length) ?? 0) + 1);
    const [cols, n] = [...counts].sort((a, b) => b[1] - a[1])[0];
    // Почти все строки одной ширины — значит, это действительно таблица.
    if (cols >= 3 && n / rows.length >= 0.9 && cols > bestCols) {
      best = rows;
      bestCols = cols;
    }
  }
  if (!best) return null;
  // Заголовок: в первой строке нет чисел и дат там, где ниже они есть.
  const [first, second] = best;
  const header =
    !first.some(looksLikeData) && second.some((c, i) => looksLikeData(c) && !!first[i]);
  return { rows: best, cols: bestCols, header };
}

export function parseImport(text: string): [string, string][] {
  return parseImportDetailed(text).pairs;
}

/**
 * Убирает из слова или перевода служебный мусор заметок: нумерацию и маркеры
 * в начале, знак «=» («stove (= cooker)» → «stove (cooker)»), лишние пробелы
 * и знаки препинания на конце.
 */
export function tidy(text: string): string {
  return text
    .replace(/[\u00a0\u200b\ufeff]/g, ' ')
    .replace(/^\s*(?:\d+[.)]|[-–—•*·])\s+/, '')
    .replace(/\(\s*=\s*/g, '(')
    .replace(/^\s*=\s*/, '')
    .replace(/\s+=\s+/g, ', ')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\s+([,;:!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .replace(/[\s,;:.]+$/, '')
    .trim();
}
