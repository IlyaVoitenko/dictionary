'use client';

import Link from 'next/link';
import { useState } from 'react';
import Icon from '@/components/Icon';
import { lastStudied, setStats, words } from '@/lib/insights';
import { actions, useStore } from '@/lib/store';
import { langName } from '@/lib/types';
import { setUi } from '@/lib/ui';

type Tab = 'sets' | 'folders';
type Sort = 'recent' | 'created' | 'title' | 'progress';

const DAY = 86_400_000;

function when(t: number): string {
  if (!t) return 'Ещё не изучали';
  const days = Math.floor((Date.now() - t) / DAY);
  if (days <= 0) return 'Сегодня';
  if (days === 1) return 'Вчера';
  if (days < 7) return 'На этой неделе';
  if (days < 31) return 'В этом месяце';
  return 'Давно';
}

export default function Library() {
  const s = useStore();
  const [tab, setTab] = useState<Tab>('sets');
  const [sort, setSort] = useState<Sort>('recent');
  const [filter, setFilter] = useState('');

  if (!s.loaded) return <div className="loading">Загрузка…</div>;

  const f = filter.trim().toLowerCase();
  const rows = s.sets
    .filter((x) => !f || x.title.toLowerCase().includes(f))
    .map((set) => ({ set, studied: lastStudied(s, set), stats: setStats(s, set) }))
    .sort((a, b) => {
      if (sort === 'title') return a.set.title.localeCompare(b.set.title);
      if (sort === 'created') return b.set.createdAt - a.set.createdAt;
      if (sort === 'progress') {
        return b.stats.mastered / (b.stats.total || 1) - a.stats.mastered / (a.stats.total || 1);
      }
      return b.studied - a.studied || b.set.updatedAt - a.set.updatedAt;
    });

  // При сортировке по недавним наборы группируются по времени последнего занятия.
  const groups: { label: string; items: typeof rows }[] = [];
  for (const r of rows) {
    const label = sort === 'recent' ? when(r.studied) : '';
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(r);
    else groups.push({ label, items: [r] });
  }

  const newFolder = () => {
    const name = prompt('Название папки')?.trim();
    if (name) actions.addFolder(name);
  };

  return (
    <div className="container stack" style={{ maxWidth: 880 }}>
      <h1>Ваша библиотека</h1>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'sets'} className={tab === 'sets' ? 'active' : ''} onClick={() => setTab('sets')}>
          Наборы ({s.sets.length})
        </button>
        <button
          role="tab"
          aria-selected={tab === 'folders'}
          className={tab === 'folders' ? 'active' : ''}
          onClick={() => setTab('folders')}
        >
          Папки ({s.folders.length})
        </button>
      </div>

      {tab === 'sets' ? (
        <>
          <div className="row between">
            <select
              className="select"
              style={{ background: 'var(--surface)' }}
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              aria-label="Сортировка"
            >
              <option value="recent">Недавно изученные</option>
              <option value="created">Недавно созданные</option>
              <option value="title">По названию</option>
              <option value="progress">По прогрессу</option>
            </select>
            <input
              className="input"
              style={{ maxWidth: 280, background: 'var(--surface)' }}
              placeholder="Фильтр по названию"
              aria-label="Фильтр по названию"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>

          {rows.length === 0 && (
            <div className="panel center stack">
              <p className="muted">{f ? 'Наборов с таким названием нет.' : 'В библиотеке пока нет наборов.'}</p>
              <div className="row" style={{ justifyContent: 'center' }}>
                <Link href="/sets/new" className="btn primary">
                  Создать набор
                </Link>
                <Link href="/catalog" className="btn">
                  Открыть каталог
                </Link>
              </div>
            </div>
          )}

          {groups.map((g) => (
            <div key={g.label} className="stack" style={{ gap: 10 }}>
              {g.label && <div className="group-label">{g.label}</div>}
              {g.items.map(({ set, stats }) => (
                <Link key={set.id} href={`/sets/${set.id}`} className="lib-row">
                  <span className="meta">
                    {words(stats.total)}
                    <span className="sep" />
                    {langName(set.termLang)} → {langName(set.defLang)}
                    {stats.mastered + stats.learning > 0 && (
                      <>
                        <span className="sep" />
                        {Math.round((stats.mastered / (stats.total || 1)) * 100)}% выучено
                      </>
                    )}
                  </span>
                  <span className="title">{set.title}</span>
                </Link>
              ))}
            </div>
          ))}
        </>
      ) : (
        <>
          {s.folders.length === 0 && (
            <div className="panel center stack">
              <p className="muted">Папки помогают разложить наборы по темам или уровням.</p>
            </div>
          )}
          {s.folders.map((folder) => {
            const count = s.sets.filter((x) => x.folderId === folder.id).length;
            return (
              <Link
                key={folder.id}
                href="/"
                className="lib-row"
                onClick={() => setUi({ folder: folder.id, query: '' })}
              >
                <span className="meta">
                  {count} {count === 1 ? 'набор' : count >= 2 && count <= 4 ? 'набора' : 'наборов'}
                </span>
                <span className="title row" style={{ gap: 10 }}>
                  <Icon name="folder" />
                  {folder.name}
                </span>
              </Link>
            );
          })}
          <div>
            <button className="btn" onClick={newFolder}>
              Создать папку
            </button>
          </div>
        </>
      )}
    </div>
  );
}
