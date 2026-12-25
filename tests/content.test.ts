import { describe, expect, it } from 'vitest';
import { catalogFor, DEF_LANGS } from '@/lib/catalog';
import { UI_LANGS } from '@/lib/i18n';
import en from '@/lib/i18n/locales/en';
import de from '@/lib/i18n/locales/de';
import es from '@/lib/i18n/locales/es';
import fr from '@/lib/i18n/locales/fr';
import it_ from '@/lib/i18n/locales/it';
import pl from '@/lib/i18n/locales/pl';
import pt from '@/lib/i18n/locales/pt';
import ru from '@/lib/i18n/locales/ru';
import uk from '@/lib/i18n/locales/uk';
import { CATALOG_BASE, STARTER_SLUGS } from '@/lib/seed';

const DICTS: Record<string, Record<string, string>> = { en, de, es, fr, it: it_, pl, pt, ru, uk };
const others = Object.entries(DICTS).filter(([lang]) => lang !== 'en');
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const tags = (s: string) => [...s.matchAll(/<\/?(\w+)>/g)].map((m) => m[0]).sort();
const ROMANCE = ['es', 'fr', 'it', 'pt'];
const PLURAL = /_(zero|one|two|few|many|other)$/;

describe('interface translations', () => {
  it('has a dictionary for every language in the picker', () => {
    expect(UI_LANGS.map((l) => l.code).sort()).toEqual(Object.keys(DICTS).sort());
  });

  it.each(others)('%s has exactly the English keys, apart from plural forms', (_lang, dict) => {
    const base = (d: Record<string, string>) => new Set(Object.keys(d).map((k) => k.replace(PLURAL, '')));
    expect([...base(dict)].sort()).toEqual([...base(en)].sort());
  });

  it.each(Object.entries(DICTS))('%s has every plural form its grammar needs', (lang, dict) => {
    const needed = new Intl.PluralRules(lang).resolvedOptions().pluralCategories;
    const stems = new Set(Object.keys(en).filter((k) => PLURAL.test(k)).map((k) => k.replace(PLURAL, '')));
    for (const stem of stems) {
      for (const cat of needed) {
        // In Romance languages "many" is only used for millions, which the interface never shows.
        if (cat === 'many' && ROMANCE.includes(lang)) continue;
        expect(dict, `${stem}_${cat}`).toHaveProperty([`${stem}_${cat}`]);
      }
    }
  });

  it.each(others)('%s keeps the placeholders and tags of the English text', (_lang, dict) => {
    for (const [key, text] of Object.entries(dict)) {
      const source = en[key as keyof typeof en] ?? en[`${key.replace(PLURAL, '')}_other` as keyof typeof en];
      if (!source) continue;
      // A plural form may leave {n} out ("one day"), but must not invent a placeholder.
      for (const p of placeholders(text)) expect(placeholders(source), key).toContain(p);
      if (!PLURAL.test(key)) expect(placeholders(text), key).toEqual(placeholders(source));
      expect(tags(text), key).toEqual(tags(source));
    }
  });

  it.each(Object.entries(DICTS))('%s has no empty strings', (_lang, dict) => {
    for (const [key, text] of Object.entries(dict)) expect(text.trim(), key).not.toBe('');
  });
});

describe('catalog', () => {
  it('has unique sets with unique words', () => {
    const slugs = CATALOG_BASE.map((b) => b.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const b of CATALOG_BASE) expect(new Set(b.terms).size, b.slug).toBe(b.terms.length);
    for (const s of STARTER_SLUGS) expect(slugs).toContain(s);
  });

  it.each(DEF_LANGS)('translates every word into %s', (lang) => {
    const sets = catalogFor('en', lang);
    expect(sets).toHaveLength(CATALOG_BASE.length);
    sets.forEach((s, i) => {
      expect(s.defLang).toBe(lang);
      expect(s.pairs.map((p) => p[0]), s.slug).toEqual(CATALOG_BASE[i].terms);
      for (const [term, def] of s.pairs) expect(def?.trim(), `${s.slug}: ${term}`).toBeTruthy();
    });
  });

  it.each(UI_LANGS.map((l) => l.code))('has titles and descriptions in %s', (lang) => {
    for (const s of catalogFor(lang, 'ru')) {
      expect(s.title.trim(), s.slug).not.toBe('');
      expect(s.description.trim(), s.slug).not.toBe('');
    }
  });

  it('falls back to English titles for an unknown interface language', () => {
    expect(catalogFor('xx', 'ru')[0].title).toBe(catalogFor('en', 'ru')[0].title);
  });
});
