import { CATALOG_BASE, type CatalogSet } from '../seed';
import de from './de';
import en from './en';
import es from './es';
import fr from './fr';
import it from './it';
import pl from './pl';
import pt from './pt';
import ru from './ru';
import uk from './uk';

/** Тексты одного набора на одном языке. У английского переводов слов нет: сами слова английские. */
export interface CatalogText {
  title: string;
  description: string;
  defs?: string[];
}

const TEXTS: Record<string, Record<string, CatalogText>> = { en, es, de, fr, it, pt, pl, uk, ru };

/** Языки, на которые переведены слова каталога. */
export const DEF_LANGS = ['es', 'de', 'fr', 'it', 'pt', 'pl', 'uk', 'ru'] as const;
export type DefLang = (typeof DEF_LANGS)[number];

const STORAGE = 'endwords:catalogLang';
const isDefLang = (v: unknown): v is DefLang => DEF_LANGS.some((l) => l === v);

/**
 * Язык перевода по умолчанию: выбранный раньше, иначе язык интерфейса,
 * а при английском интерфейсе — язык браузера. Если ничего не подошло — русский.
 */
export function defaultDefLang(uiLang: string): DefLang {
  try {
    const saved = localStorage.getItem(STORAGE);
    if (isDefLang(saved)) return saved;
  } catch {
    /* хранилище недоступно */
  }
  if (isDefLang(uiLang)) return uiLang;
  if (typeof navigator !== 'undefined') {
    for (const l of navigator.languages ?? [navigator.language]) {
      const code = l.slice(0, 2).toLowerCase();
      if (isDefLang(code)) return code;
    }
  }
  return 'ru';
}

export function saveDefLang(lang: DefLang) {
  try {
    localStorage.setItem(STORAGE, lang);
  } catch {
    /* хранилище недоступно */
  }
}

/** Каталог с названиями на языке интерфейса и переводами слов на выбранном языке. */
export function catalogFor(uiLang: string, defLang: DefLang): CatalogSet[] {
  const titles = TEXTS[uiLang] ?? en;
  const words = TEXTS[defLang];
  return CATALOG_BASE.map((b) => {
    const text = titles[b.slug] ?? en[b.slug];
    const defs = words[b.slug]?.defs ?? [];
    return {
      slug: b.slug,
      title: text.title,
      description: text.description,
      termLang: b.termLang,
      defLang,
      level: b.level,
      pairs: b.terms.map((term, i): [string, string] => [term, defs[i] ?? '']),
    };
  });
}
