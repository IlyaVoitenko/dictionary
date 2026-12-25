'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import en from './locales/en';

/** Словарь: каждому ключу английского словаря соответствует строка. */
export type Dict = Record<keyof typeof en, string>;
export type Key = keyof typeof en;
/** Ключи с формами числа: в словаре лежат как «ключ_one», «ключ_other» и т. д. */
export type PluralKey = {
  [K in Key]: K extends `${infer Base}_other` ? Base : never;
}[Key];

export const UI_LANGS = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'de', name: 'Deutsch' },
  { code: 'fr', name: 'Français' },
  { code: 'it', name: 'Italiano' },
  { code: 'pt', name: 'Português' },
  { code: 'pl', name: 'Polski' },
  { code: 'uk', name: 'Українська' },
  { code: 'ru', name: 'Русский' },
] as const;

export type UiLang = (typeof UI_LANGS)[number]['code'];

const LOADERS: Record<Exclude<UiLang, 'en'>, () => Promise<{ default: Dict }>> = {
  es: () => import('./locales/es'),
  de: () => import('./locales/de'),
  fr: () => import('./locales/fr'),
  it: () => import('./locales/it'),
  pt: () => import('./locales/pt'),
  pl: () => import('./locales/pl'),
  uk: () => import('./locales/uk'),
  ru: () => import('./locales/ru'),
};

const STORAGE = 'endwords:lang';
const isLang = (v: unknown): v is UiLang => UI_LANGS.some((l) => l.code === v);

interface I18nState {
  lang: UiLang;
  dict: Dict;
  /** Словарь выбранного языка уже загружен. */
  ready: boolean;
}

const SERVER: I18nState = { lang: 'en', dict: en, ready: false };
let state: I18nState = SERVER;
let started = false;
const listeners = new Set<() => void>();

function set(next: I18nState) {
  state = next;
  if (typeof document !== 'undefined') document.documentElement.lang = next.lang;
  listeners.forEach((l) => l());
}

async function load(lang: UiLang) {
  if (lang === 'en') return set({ lang, dict: en, ready: true });
  try {
    const dict = (await LOADERS[lang]()).default;
    set({ lang, dict, ready: true });
  } catch {
    // Словарь не загрузился (нет сети): остаёмся на английском, он всегда под рукой.
    set({ lang: 'en', dict: en, ready: true });
  }
}

function start() {
  if (started || typeof window === 'undefined') return;
  started = true;
  let saved: unknown = null;
  try {
    saved = localStorage.getItem(STORAGE);
  } catch {
    /* хранилище недоступно */
  }
  load(isLang(saved) ? saved : 'en');
}

export function setLang(lang: UiLang) {
  try {
    localStorage.setItem(STORAGE, lang);
  } catch {
    /* хранилище недоступно */
  }
  return load(lang);
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  start();
  return () => {
    listeners.delete(fn);
  };
}

type Params = Record<string, string | number>;

const fill = (s: string, params?: Params) =>
  params ? s.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m)) : s;

const rules = new Map<string, Intl.PluralRules>();

function makeApi({ lang, dict, ready }: I18nState) {
  const raw = (key: string) => (dict as Record<string, string>)[key] ?? (en as Record<string, string>)[key];

  /** Обычная строка; `{имя}` заменяется значением из params. */
  const t = (key: Key, params?: Params) => fill(raw(key) ?? key, params);

  /** Строка с числом: форма выбирается по правилам языка, `{n}` — само число. */
  const tn = (key: PluralKey, n: number, params?: Params) => {
    let rule = rules.get(lang);
    if (!rule) rules.set(lang, (rule = new Intl.PluralRules(lang)));
    const s = raw(`${key}_${rule.select(n)}`) ?? raw(`${key}_other`) ?? key;
    return fill(s, { n, ...params });
  };

  /**
   * Строка с разметкой: `<a>текст</a>` превращается в элемент, который вернёт tags.a.
   * Нужна там, где внутри фразы стоит ссылка или выделение.
   */
  const rich = (key: Key, tags: Record<string, (text: string) => ReactNode>, params?: Params): ReactNode[] => {
    const out: ReactNode[] = [];
    const re = /<(\w+)>(.*?)<\/\1>/g;
    const s = t(key, params);
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(s))) {
      if (m.index > last) out.push(s.slice(last, m.index));
      const render = tags[m[1]];
      out.push(<span key={m.index}>{render ? render(m[2]) : m[2]}</span>);
      last = m.index + m[0].length;
    }
    if (last < s.length) out.push(s.slice(last));
    return out;
  };

  /** Текст ошибки по коду, который вернул сервер или хранилище. */
  const tErr = (code: string | null | undefined) => raw(`err.${code}`) ?? raw('err.generic');

  /** Название языка набора («английский», «немецкий») на языке интерфейса. */
  const langName = (code: string) => {
    try {
      const name = new Intl.DisplayNames([lang], { type: 'language' }).of(code) ?? code;
      return name.charAt(0).toLocaleUpperCase(lang) + name.slice(1);
    } catch {
      return code;
    }
  };

  return { lang, ready, t, tn, rich, tErr, langName };
}

export type I18n = ReturnType<typeof makeApi>;

let cached: { state: I18nState; api: I18n } | null = null;

/** Переводы для компонента. Английский — язык по умолчанию. */
export function useI18n(): I18n {
  const s = useSyncExternalStore(
    subscribe,
    () => state,
    () => SERVER,
  );
  if (!cached || cached.state !== s) cached = { state: s, api: makeApi(s) };
  return cached.api;
}
