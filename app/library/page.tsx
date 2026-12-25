'use client';

import Link from 'next/link';
import { useState } from 'react';
import Icon from '@/components/Icon';
import { useI18n } from '@/lib/i18n';
import { lastStudied, setStats } from '@/lib/insights';
import { actions, useStore } from '@/lib/store';
import { setUi } from '@/lib/ui';

type Tab = 'sets' | 'folders';
type Sort = 'recent' | 'created' | 'title' | 'progress';

const DAY = 86_400_000;

/** Ключ подписи группы: когда набор изучали в последний раз. */
function when(at: number) {
  if (!at) return 'library.when.never';
  const days = Math.floor((Date.now() - at) / DAY);
  if (days <= 0) return 'library.when.today';
  if (days === 1) return 'library.when.yesterday';
  if (days < 7) return 'library.when.week';
  if (days < 31) return 'library.when.month';
  return 'library.when.long';
}

export default function Library() {
  const s = useStore();
  const { t, tn, langName } = useI18n();
  const [tab, setTab] = useState<Tab>('sets');
  const [sort, setSort] = useState<Sort>('recent');
  const [filter, setFilter] = useState('');

  if (!s.loaded) return <div className="loading">{t('common.loading')}</div>;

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
  const groups: { label: ReturnType<typeof when> | ''; items: typeof rows }[] = [];
  for (const r of rows) {
    const label = sort === 'recent' ? when(r.studied) : ('' as const);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(r);
    else groups.push({ label, items: [r] });
  }

  const newFolder = () => {
    const name = prompt(t('shell.folderPrompt'))?.trim();
    if (name) actions.addFolder(name);
  };

  return (
    <div className="container stack" style={{ maxWidth: 880 }}>
      <h1>{t('library.title')}</h1>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'sets'} className={tab === 'sets' ? 'active' : ''} onClick={() => setTab('sets')}>
          {t('library.tab.sets', { n: s.sets.length })}
        </button>
        <button
          role="tab"
          aria-selected={tab === 'folders'}
          className={tab === 'folders' ? 'active' : ''}
          onClick={() => setTab('folders')}
        >
          {t('library.tab.folders', { n: s.folders.length })}
        </button>
      </div>

      {tab === 'sets' ? (
        <>
          <div className="row between">
            <select
              className="select"
              style={{ backgroundColor: 'var(--surface)' }}
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              aria-label={t('library.sort.label')}
            >
              <option value="recent">{t('library.sort.recent')}</option>
              <option value="created">{t('library.sort.created')}</option>
              <option value="title">{t('library.sort.title')}</option>
              <option value="progress">{t('library.sort.progress')}</option>
            </select>
            <input
              className="input"
              style={{ maxWidth: 280, backgroundColor: 'var(--surface)' }}
              placeholder={t('library.filter')}
              aria-label={t('library.filter')}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>

          {rows.length === 0 && (
            <div className="panel center stack">
              <p className="muted">{f ? t('library.empty.filtered') : t('library.empty.all')}</p>
              <div className="row" style={{ justifyContent: 'center' }}>
                <Link href="/sets/new" className="btn primary">
                  {t('common.createSet')}
                </Link>
                <Link href="/catalog" className="btn">
                  {t('common.openCatalog')}
                </Link>
              </div>
            </div>
          )}

          {groups.map((g) => (
            <div key={g.label} className="stack" style={{ gap: 10 }}>
              {g.label && <div className="group-label">{t(g.label)}</div>}
              {g.items.map(({ set, stats }) => (
                <Link key={set.id} href={`/sets/${set.id}`} className="lib-row">
                  <span className="meta">
                    {tn('common.words', stats.total)}
                    <span className="sep" />
                    {langName(set.termLang)} → {langName(set.defLang)}
                    {stats.mastered + stats.learning > 0 && (
                      <>
                        <span className="sep" />
                        {t('library.percentMastered', { percent: Math.round((stats.mastered / (stats.total || 1)) * 100) })}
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
              <p className="muted">{t('library.folders.empty')}</p>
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
                  {tn('common.sets', count)}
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
              {t('library.folders.create')}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
