'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Icon from '@/components/Icon';
import ShareDialog from '@/components/ShareDialog';
import WithSet from '@/components/WithSet';
import { useI18n } from '@/lib/i18n';
import { useDialog, useEscape } from '@/lib/useDialog';
import { actions, useStore } from '@/lib/store';
import { loadDeck, saveDeck, type Deck } from '@/lib/deck';
import { formatTime, isHard, speak, statusOf, shuffle } from '@/lib/study';
import type { StudySet } from '@/lib/types';

const MODES = [
  { slug: 'flashcards', icon: 'cards', color: 'c-indigo', name: 'set.mode.flashcards' },
  { slug: 'learn', icon: 'learn', color: 'c-sky', name: 'set.mode.learn' },
  { slug: 'write', icon: 'write', color: 'c-violet', name: 'set.mode.write' },
  { slug: 'spell', icon: 'ear', color: 'c-pink', name: 'set.mode.dictation' },
  { slug: 'test', icon: 'test', color: 'c-teal', name: 'set.mode.test' },
] as const;

const GAMES = [
  { slug: 'match', icon: 'match', color: 'c-orange', name: 'set.game.match' },
  { slug: 'blitz', icon: 'bolt', color: 'c-sun', name: 'set.game.blitz' },
  { slug: 'rain', icon: 'rain', color: 'c-sky', name: 'set.game.avalanche' },
] as const;

function SetView({ set }: { set: StudySet }) {
  const router = useRouter();
  const s = useStore();
  const { t, rich, langName } = useI18n();
  const [deck, setDeckState] = useState(() => loadDeck(set));
  const [flipped, setFlipped] = useState(false);
  const [filter, setFilter] = useState<'all' | 'starred' | 'hard'>('all');
  const [sort, setSort] = useState<'orig' | 'abc'>('orig');
  const [exporting, setExporting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  useEscape(menu, () => setMenu(false));
  const exportBox = useDialog<HTMLDivElement>(exporting, () => setExporting(false), '[aria-haspopup="menu"]');

  const total = set.cards.length;
  const n = total || 1;
  const counts = { new: 0, learning: 0, mastered: 0 };
  set.cards.forEach((c) => counts[statusOf(s.progress[c.id])]++);
  const starred = set.cards.filter((c) => c.starred).length;

  const hard = set.cards.filter((c) => isHard(s.progress[c.id]));
  let cards = filter === 'starred' ? set.cards.filter((c) => c.starred) : filter === 'hard' ? hard : set.cards;
  if (sort === 'abc') cards = [...cards].sort((a, b) => a.term.localeCompare(b.term));

  const text = set.cards.map((c) => `${c.term}\t${c.def}`).join('\n');
  const best = s.best[set.id];
  // Колода превью: порядок, сторона и место запоминаются и общие с режимом карточек.
  const live = deck.order.map((id) => set.cards.find((c) => c.id === id)).filter((c) => !!c);
  const seen = new Set(deck.order);
  const pile = [...live, ...set.cards.filter((c) => !seen.has(c.id))];
  const idx = Math.min(deck.idx, Math.max(0, pile.length - 1));
  const current = pile[idx];
  const back = deck.front === 'term' ? 'def' : 'term';

  const setDeck = (d: Deck) => {
    setFlipped(false);
    setDeckState(d);
    saveDeck(set.id, d);
  };
  const ids = pile.map((c) => c.id);
  const go = (d: number) => setDeck({ ...deck, order: ids, idx: Math.max(0, Math.min(pile.length - 1, idx + d)) });
  const toggleShuffle = () => {
    if (deck.shuffled) {
      // Возвращаем исходный порядок, оставаясь на той же карточке.
      const orig = set.cards.map((c) => c.id);
      setDeck({ ...deck, shuffled: false, order: orig, idx: Math.max(0, orig.indexOf(current?.id ?? '')) });
    } else setDeck({ ...deck, shuffled: true, order: shuffle(ids), idx: 0 });
  };

  return (
    <div className="container stack" style={{ maxWidth: 880 }}>
      <div>
        <h1>{set.title}</h1>
        <p className="muted small" style={{ marginTop: 6 }}>
          {set.description && <>{set.description} </>}
          {langName(set.termLang)} → {langName(set.defLang)}
        </p>
      </div>

      <div className="modes">
        {MODES.map((m) => (
          <Link key={m.slug} href={`/sets/${set.id}/${m.slug}`} className="mode">
            <span className={`ico ${m.color}`}>
              <Icon name={m.icon} />
            </span>
            <span>{t(m.name)}</span>
          </Link>
        ))}
      </div>

      <div className="stack" style={{ gap: 10 }}>
        <h2 className="sub">{t('set.games')}</h2>
        <div className="modes">
          {GAMES.map((m) => {
            const record =
              m.slug === 'match'
                ? best && formatTime(best)
                : s.scores[`${m.slug}:${set.id}`] || null;
            return (
              <Link key={m.slug} href={`/sets/${set.id}/${m.slug}`} className="mode">
                <span className={`ico ${m.color}`}>
                  <Icon name={m.icon} />
                </span>
                <span>
                  {t(m.name)}
                  {record && <small>{t('common.record', { value: record })}</small>}
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {current && (
        <div>
          <button
            className={`flash compact ${flipped ? 'flipped' : ''}`}
            onClick={() => setFlipped((f) => !f)}
            aria-label={t('set.flip')}
          >
            <div className="flash-in" key={current.id}>
              <div className="face">
                <small>{t(deck.front === 'term' ? 'common.term' : 'common.definition')}</small>
                {current[deck.front]}
              </div>
              <div className="face back">
                <small>{t(back === 'term' ? 'common.term' : 'common.definition')}</small>
                {current.image && <img src={current.image} alt="" referrerPolicy="no-referrer" />}
                {current[back]}
              </div>
            </div>
          </button>
          <div className="preview-bar">
            <span className="row" style={{ gap: 0 }}>
              <button
                className="icon-btn"
                aria-label={t('set.speak', { term: current.term })}
                onClick={() => speak(current.term, set.termLang)}
              >
                <Icon name="sound" />
              </button>
              <button
                className={`icon-btn ${current.starred ? 'on' : ''}`}
                aria-label={current.starred ? t('set.unstar') : t('set.star')}
                aria-pressed={!!current.starred}
                onClick={() => actions.toggleStar(set.id, current.id)}
              >
                <Icon name="star" filled={!!current.starred} />
              </button>
              <button
                className={`icon-btn ${deck.shuffled ? 'on' : ''}`}
                aria-label={t('flashcards.shuffle')}
                title={t('flashcards.shuffle')}
                aria-pressed={deck.shuffled}
                onClick={toggleShuffle}
              >
                <Icon name="shuffle" />
              </button>
              <button
                className={`icon-btn ${deck.front === 'def' ? 'on' : ''}`}
                aria-label={t(deck.front === 'term' ? 'flashcards.front.term' : 'flashcards.front.def')}
                title={t(deck.front === 'term' ? 'flashcards.front.term' : 'flashcards.front.def')}
                aria-pressed={deck.front === 'def'}
                onClick={() => setDeck({ ...deck, order: ids, idx, front: back })}
              >
                <Icon name="swap" />
              </button>
            </span>
            <span className="pager">
              <button
                className="icon-btn bordered"
                aria-label={t('set.prevCard')}
                disabled={idx === 0}
                onClick={() => go(-1)}
              >
                <Icon name="left" />
              </button>
              {idx + 1} / {pile.length}
              <button
                className="icon-btn bordered"
                aria-label={t('set.nextCard')}
                disabled={idx >= pile.length - 1}
                onClick={() => go(1)}
              >
                <Icon name="right" />
              </button>
            </span>
            <Link
              href={`/sets/${set.id}/flashcards`}
              className="icon-btn"
              aria-label={t('set.fullscreen.label')}
              title={t('set.fullscreen.title')}
            >
              <Icon name="expand" />
            </Link>
          </div>
        </div>
      )}

      <div className="row between">
        <div className="row small" style={{ gap: 16 }}>
          {(['mastered', 'learning', 'new'] as const).map((k) => (
            <span key={k}>
              <span className={`dot ${k}`} />
              {rich('set.statusCount', { b: (x) => <b>{x}</b> }, { label: t(`common.status.${k}`), count: counts[k] })}
            </span>
          ))}
        </div>
        <div className="row" style={{ gap: 8 }}>
          <select
            className="select"
            style={{ backgroundColor: 'var(--surface)' }}
            value={set.folderId ?? ''}
            onChange={(e) => actions.moveSet(set.id, e.target.value || null)}
            aria-label={t('set.folder')}
          >
            <option value="">{t('set.noFolder')}</option>
            {s.folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
          <div className="more">
            <button
              className={`icon-btn bordered ${menu ? 'on' : ''}`}
              aria-label={t('set.actions')}
              title={t('set.actions')}
              aria-haspopup="menu"
              aria-expanded={menu}
              onClick={() => setMenu((v) => !v)}
            >
              <Icon name="more" />
            </button>
            {menu && (
              <>
                <div className="more-back" onClick={() => setMenu(false)} />
                {/* Любой пункт — действие, после него меню закрывается. */}
                <div className="more-menu" role="menu" onClick={() => setMenu(false)}>
                  <Link href={`/sets/${set.id}/edit`} role="menuitem">
                    <Icon name="edit" />
                    {t('set.edit.title')}
                  </Link>
                  <button
                    role="menuitem"
                    onClick={() => {
                      const id = actions.duplicateSet(set.id, (title) => t('set.copyTitle', { title }));
                      if (id) router.push(`/sets/${id}`);
                    }}
                  >
                    <Icon name="copy" />
                    {t('set.duplicate.title')}
                  </button>
                  <button role="menuitem" onClick={() => setSharing(true)}>
                    <Icon name="link" />
                    {t('set.share.title')}
                  </button>
                  <button role="menuitem" onClick={() => setExporting(true)}>
                    <Icon name="share" />
                    {t('set.export.title')}
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => {
                      if (confirm(t('set.resetConfirm'))) actions.resetProgress(set.id);
                    }}
                  >
                    <Icon name="repeat" />
                    {t('set.reset')}
                  </button>
                  <button
                    role="menuitem"
                    className="danger"
                    onClick={() => {
                      if (confirm(t('set.deleteConfirm', { title: set.title }))) {
                        actions.deleteSet(set.id);
                        router.push('/');
                      }
                    }}
                  >
                    <Icon name="trash" />
                    {t('set.delete.title')}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="meter big">
        <i className="m-mastered" style={{ width: `${(counts.mastered / n) * 100}%` }} />
        <i className="m-learning" style={{ width: `${(counts.learning / n) * 100}%` }} />
      </div>

      <div className="row between section">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
          <h2>{t('set.wordsHeading', { n: total })}</h2>
          <Link href={`/sets/${set.id}/edit#add`} className="btn sm">
            {t('set.addWords')}
          </Link>
          <Link href={`/sets/${set.id}/edit#import`} className="btn sm">
            {t('set.addFromFile')}
          </Link>
        </div>
        <div className="row">
          <button
            className={`chip ${filter === 'all' ? 'active' : ''}`}
            aria-pressed={filter === 'all'}
            onClick={() => setFilter('all')}
          >
            {t('set.filter.all')}
          </button>
          <button
            className={`chip ${filter === 'starred' ? 'active' : ''}`}
            aria-pressed={filter === 'starred'}
            onClick={() => setFilter('starred')}
          >
            {t('set.filter.starred', { n: starred })}
          </button>
          {(hard.length > 0 || filter === 'hard') && (
            <button
              className={`chip ${filter === 'hard' ? 'active' : ''}`}
              aria-pressed={filter === 'hard'}
              onClick={() => setFilter('hard')}
            >
              {t('set.filter.hard', { n: hard.length })}
            </button>
          )}
          <select
            className="select"
            style={{ backgroundColor: 'var(--surface)' }}
            value={sort}
            onChange={(e) => setSort(e.target.value as 'orig' | 'abc')}
            aria-label={t('set.sort.label')}
          >
            <option value="orig">{t('set.sort.orig')}</option>
            <option value="abc">{t('set.sort.abc')}</option>
          </select>
        </div>
      </div>

      {cards.length === 0 && (
        <p className="muted">{t('set.noStarred')}</p>
      )}

      {cards.map((c) => (
        <div key={c.id} className="term-row">
          <span className="t">
            <span className={`dot ${statusOf(s.progress[c.id])}`} title={t(`common.status.${statusOf(s.progress[c.id])}`)} />
            {c.term}
          </span>
          <span className="d">
            {c.def}
            {c.example && <span className="note">{c.example}</span>}
          </span>
          <span className="acts row" style={{ gap: 0, flexWrap: 'nowrap' }}>
            <button
              className={`icon-btn ${c.starred ? 'on' : ''}`}
              aria-label={c.starred ? t('set.unstarTerm', { term: c.term }) : t('set.starTerm', { term: c.term })}
              aria-pressed={!!c.starred}
              onClick={() => actions.toggleStar(set.id, c.id)}
            >
              <Icon name="star" filled={!!c.starred} />
            </button>
            <button
              className="icon-btn"
              aria-label={t('set.speak', { term: c.term })}
              onClick={() => speak(c.term, set.termLang)}
            >
              <Icon name="sound" />
            </button>
          </span>
        </div>
      ))}

      {sharing && <ShareDialog set={set} onClose={() => setSharing(false)} />}

      {exporting && (
        <div className="modal-back" onClick={() => setExporting(false)}>
          <div
            ref={exportBox}
            tabIndex={-1}
            className="panel modal stack"
            role="dialog"
            aria-modal="true"
            aria-label={t('set.export.label')}
            onClick={(e) => e.stopPropagation()}
          >
            <h2>{t('set.export.label')}</h2>
            <p className="muted small">
              {t('set.export.hint')}
            </p>
            <textarea className="textarea" readOnly value={text} />
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button className="btn ghost" onClick={() => setExporting(false)}>
                {t('common.close')}
              </button>
              <button
                className="btn primary"
                onClick={async () => {
                  await navigator.clipboard.writeText(text);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                {copied ? t('common.copied') : t('common.copy')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SetPage() {
  return <WithSet>{(set) => <SetView key={set.id} set={set} />}</WithSet>;
}
