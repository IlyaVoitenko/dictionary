'use client';

import Link from 'next/link';
import { useRef } from 'react';
import Icon from '@/components/Icon';
import { actions, currentStreak, useAccount, useStore } from '@/lib/store';
import { useI18n } from '@/lib/i18n';
import { lastStudied, setStats } from '@/lib/insights';
import { statusOf } from '@/lib/study';
import { setUi, useUi } from '@/lib/ui';

export default function Home() {
  const s = useStore();
  const acc = useAccount();
  const { t, tn, rich, langName } = useI18n();
  const { query: q, folder } = useUi();
  const fileRef = useRef<HTMLInputElement>(null);

  if (!s.loaded) return <div className="loading">{t('common.loading')}</div>;

  const now = Date.now();
  let due = 0;
  let mastered = 0;
  for (const set of s.sets) {
    for (const c of set.cards) {
      const p = s.progress[c.id];
      if (p && p.due <= now) due++;
      if (statusOf(p) === 'mastered') mastered++;
    }
  }

  const query = q.trim().toLowerCase();
  const activeFolder = s.folders.find((f) => f.id === folder);
  const sets = s.sets.filter((set) => {
    if (activeFolder && set.folderId !== activeFolder.id) return false;
    if (!query) return true;
    return (
      set.title.toLowerCase().includes(query) ||
      set.cards.some(
        (c) => c.term.toLowerCase().includes(query) || c.def.toLowerCase().includes(query),
      )
    );
  });
  const streak = currentStreak(s);

  // «Продолжить»: сначала наборы, которые изучали последними, затем остальные.
  const jump = s.sets
    .map((set) => ({ set, at: lastStudied(s, set), stats: setStats(s, set) }))
    .filter((x) => x.stats.total > 0)
    .sort((a, b) => b.at - a.at)
    .slice(0, 6);
  const started = jump.some((x) => x.at > 0);

  const download = () => {
    const blob = new Blob([actions.exportAll()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'end-words-backup.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const restore = async (file?: File) => {
    if (!file) return;
    if (!confirm(t('home.backup.confirm'))) return;
    if (!actions.importAll(await file.text())) alert(t('home.backup.failed'));
  };

  const heading = query
    ? t('home.results', { query: q.trim() })
    : activeFolder
      ? activeFolder.name
      : t('home.yourSets');

  return (
    <div className="container">
      <h1 className="sr-only">{t('shell.nav.home')}</h1>
      {!query && !activeFolder && jump.length > 0 && (
        <section className="stack jump-section">
          <h2 className="home-h">{started ? t('common.continue') : t('home.jump.start')}</h2>
          <div className="jump">
            {jump.map(({ set, at, stats }, i) => {
              const done = stats.mastered === stats.total;
              return (
                <div key={set.id} className="jump-card">
                  <Link href={`/sets/${set.id}`} className="jump-title">
                    {set.title}
                  </Link>
                  <div className="meter big" aria-hidden>
                    <i className="m-mastered" style={{ width: `${(stats.mastered / stats.total) * 100}%` }} />
                    <i className="m-learning" style={{ width: `${(stats.learning / stats.total) * 100}%` }} />
                  </div>
                  <span className="muted small">
                    {done
                      ? t('home.jump.done')
                      : at
                        ? t('home.jump.progress', { mastered: stats.mastered, total: stats.total })
                        : tn('home.jump.notStarted', stats.total)}
                  </span>
                  {/* Залита одна кнопка на экран: повторение, а если повторять нечего — первый набор. */}
                  <Link
                    href={`/sets/${set.id}/${done ? 'flashcards' : 'learn'}`}
                    className={`btn pill ${due === 0 && i === 0 ? 'primary' : ''}`}
                  >
                    {done ? t('home.jump.flashcards') : at ? t('common.continue') : t('common.start')}
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {!query && !activeFolder && (
        <div className={`home-top ${due > 0 ? '' : 'calm'}`}>
          <div className="review-banner">
            <div className="txt">
              <h2>{due > 0 ? tn('home.review.due', due) : t('home.review.none')}</h2>
              <p className="muted small" style={{ marginTop: 4 }}>
                {due > 0
                  ? t('home.review.dueHint')
                  : t('home.review.noneHint')}
              </p>
            </div>
            {due > 0 ? (
              <Link href="/review" className="btn primary">
                {t('home.review.start')}
              </Link>
            ) : (
              <Link href="/sets/new" className="btn">
                {t('common.createSet')}
              </Link>
            )}
          </div>
          <div className="stats">
            <div className={`streak ${streak ? '' : 'cold'}`}>
              <span className="flame">
                <Icon name="fire" size={20} filled />
              </span>
              <span>
                <b>{tn('home.streak.days', streak)}</b>
                <span className="muted small">{streak ? t('home.streak.on') : t('home.streak.off')}</span>
              </span>
            </div>
            <div className="streak cold">
              <span className="flame">
                <Icon name="star" size={20} />
              </span>
              <span>
                <b>{tn('home.mastered.count', mastered)}</b>
                <span className="muted small">{t('home.mastered.hint')}</span>
              </span>
            </div>
          </div>
        </div>
      )}

      <div className={`stack ${query || activeFolder ? '' : 'section'}`}>
        <div className="row between">
          <h2 className="home-h">{heading}</h2>
          {activeFolder && !query && (
            <span className="row">
              <button
                className="btn sm"
                onClick={() => {
                  const name = prompt(t('home.folder.renamePrompt'), activeFolder.name)?.trim();
                  if (name) actions.renameFolder(activeFolder.id, name);
                }}
              >
                {t('home.folder.rename')}
              </button>
              <button
                className="btn sm danger"
                onClick={() => {
                  if (confirm(t('home.folder.deleteConfirm', { name: activeFolder.name }))) {
                    actions.deleteFolder(activeFolder.id);
                    setUi({ folder: null });
                  }
                }}
              >
                {t('home.folder.delete')}
              </button>
            </span>
          )}
        </div>

        {sets.length === 0 ? (
          <div className="panel center stack">
            <p className="muted">
              {query
                ? t('home.empty.search')
                : activeFolder
                  ? t('home.empty.folder')
                  : t('home.empty.all')}
            </p>
            <div className="row" style={{ justifyContent: 'center' }}>
              <Link href={folder ? `/sets/new?folder=${folder}` : '/sets/new'} className="btn primary">
                {t('common.createSet')}
              </Link>
              <Link href="/catalog" className="btn">
                {t('common.openCatalog')}
              </Link>
            </div>
          </div>
        ) : (
          <div className="recents">
            {sets.map((set) => {
              const n = set.cards.length || 1;
              const m = set.cards.filter((c) => statusOf(s.progress[c.id]) === 'mastered').length;
              return (
                <Link key={set.id} href={`/sets/${set.id}`} className="recent">
                  <span className="rtile">
                    <Icon name="cards" size={22} />
                  </span>
                  <span className="txt">
                    <b>{set.title}</b>
                    <span className="muted small">
                      {t(m > 0 ? 'home.set.metaProgress' : 'home.set.meta', {
                        words: tn('common.words', set.cards.length),
                        from: langName(set.termLang),
                        to: langName(set.defLang),
                        percent: Math.round((m / n) * 100),
                      })}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {!query && (
        <div className="section row">
          <span className="muted small grow">
            {acc.user ? (
              t('home.storage.synced')
            ) : (
              rich('home.storage.guest', {
                a: (text) => (
                  <Link href="/account" style={{ color: 'var(--accent-text)', fontWeight: 700 }}>
                    {text}
                  </Link>
                ),
              })
            )}
          </span>
          <button className="btn sm" onClick={download}>
            {t('home.backup.download')}
          </button>
          <button className="btn sm" onClick={() => fileRef.current?.click()}>
            {t('home.backup.restore')}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              restore(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      )}
    </div>
  );
}
