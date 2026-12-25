'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { catalogFor, DEF_LANGS, defaultDefLang, saveDefLang, type DefLang } from '@/lib/catalog';
import { actions, useStore } from '@/lib/store';

export default function Catalog() {
  const s = useStore();
  const { t, tn, lang, langName } = useI18n();
  const [picked, setPicked] = useState<DefLang | null>(null);
  if (!s.loaded) return <div className="loading">{t('common.loading')}</div>;

  // Язык перевода читается из браузера, поэтому только после загрузки.
  const defLang = picked ?? defaultDefLang(lang);
  const catalog = catalogFor(lang, defLang);

  return (
    <div className="container stack">
      <div>
        <h1>{t('catalog.title')}</h1>
        <p className="muted" style={{ marginTop: 8 }}>
          {t('catalog.lead')}
        </p>
      </div>
      <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
        <label htmlFor="catalog-lang" style={{ fontWeight: 700 }}>
          {t('catalog.defLang')}
        </label>
        <select
          id="catalog-lang"
          className="select lang-select"
          value={defLang}
          onChange={(e) => {
            const next = e.target.value as DefLang;
            saveDefLang(next);
            setPicked(next);
          }}
        >
          {DEF_LANGS.map((l) => (
            <option key={l} value={l}>
              {langName(l)}
            </option>
          ))}
        </select>
      </div>
      <div className="grid">
        {catalog.map((c) => {
          const mine = s.sets.find((x) => x.source === c.slug);
          return (
            <div key={c.slug} className="set-card">
              <div className="row between">
                <span className="badge accent">{c.level}</span>
                <span className="muted small">{tn('common.words', c.pairs.length)}</span>
              </div>
              <h3>{c.title}</h3>
              <p className="muted small">{c.description}</p>
              <p className="small grow">
                {c.pairs
                  .slice(0, 3)
                  .map((p) => `${p[0]} — ${p[1]}`)
                  .join(', ')}
                …
              </p>
              {mine ? (
                <Link href={`/sets/${mine.id}`} className="btn sm">
                  {t('catalog.open')}
                </Link>
              ) : (
                <button className="btn primary sm" onClick={() => actions.addCatalogSet(c)}>
                  {t('catalog.add')}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
