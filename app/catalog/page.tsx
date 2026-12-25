'use client';

import Link from 'next/link';
import { useI18n } from '@/lib/i18n';
import { CATALOG } from '@/lib/seed';
import { actions, useStore } from '@/lib/store';

export default function Catalog() {
  const s = useStore();
  const { t, tn } = useI18n();
  if (!s.loaded) return <div className="loading">{t('common.loading')}</div>;

  return (
    <div className="container stack">
      <div>
        <h1>{t('catalog.title')}</h1>
        <p className="muted" style={{ marginTop: 8 }}>
          {t('catalog.lead')}
        </p>
      </div>
      <div className="grid">
        {CATALOG.map((c) => {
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
                  .slice(0, 5)
                  .map((p) => p[0])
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
