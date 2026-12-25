'use client';

import Link from 'next/link';
import { CATALOG } from '@/lib/seed';
import { actions, useStore } from '@/lib/store';

export default function Catalog() {
  const s = useStore();
  if (!s.loaded) return <div className="loading">Загрузка…</div>;

  return (
    <div className="container stack">
      <div>
        <h1>Каталог готовых наборов</h1>
        <p className="muted" style={{ marginTop: 8 }}>
          Добавьте набор в библиотеку — его можно будет менять под себя.
        </p>
      </div>
      <div className="grid">
        {CATALOG.map((c) => {
          const mine = s.sets.find((x) => x.source === c.slug);
          return (
            <div key={c.slug} className="set-card">
              <div className="row between">
                <span className="badge accent">{c.level}</span>
                <span className="muted small">{c.pairs.length} слов</span>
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
                  Открыть в библиотеке
                </Link>
              ) : (
                <button className="btn primary sm" onClick={() => actions.addCatalogSet(c)}>
                  Добавить в библиотеку
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
