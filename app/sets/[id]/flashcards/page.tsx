'use client';

import Link from 'next/link';
import Icon from '@/components/Icon';
import { useCallback, useEffect, useState } from 'react';
import WithSet, { StudyHead } from '@/components/WithSet';
import { loadDeck, saveDeck } from '@/lib/deck';
import { useI18n } from '@/lib/i18n';
import { actions } from '@/lib/store';
import { shuffle, speak } from '@/lib/study';
import type { Side, StudySet } from '@/lib/types';

function Flashcards({ set }: { set: StudySet }) {
  const { t } = useI18n();
  // Колода продолжается с того места, порядка и стороны, где остановились.
  const [saved] = useState(() => loadDeck(set));
  const [order, setOrder] = useState(saved.order);
  const [idx, setIdx] = useState(saved.idx);
  const [flipped, setFlipped] = useState(false);
  const [front, setFront] = useState<Side>(saved.front);
  const [shuffled, setShuffled] = useState(saved.shuffled);
  const [starOnly, setStarOnly] = useState(false);
  // Повтор трудных — временная колода, место в ней не запоминаем.
  const [partial, setPartial] = useState(false);
  const [known, setKnown] = useState(0);
  const [unknown, setUnknown] = useState<string[]>([]);
  const [auto, setAuto] = useState(false);

  const rebuild = (opts: { shuffled?: boolean; starOnly?: boolean; ids?: string[] }) => {
    const sh = opts.shuffled ?? shuffled;
    const so = opts.starOnly ?? starOnly;
    let ids = opts.ids ?? set.cards.filter((c) => !so || c.starred).map((c) => c.id);
    if (sh) ids = shuffle(ids);
    setShuffled(sh);
    setStarOnly(so);
    setPartial(!!opts.ids);
    setOrder(ids);
    setIdx(0);
    setFlipped(false);
    setKnown(0);
    setUnknown([]);
  };

  const card = set.cards.find((c) => c.id === order[idx]);
  const finished = idx >= order.length;

  useEffect(() => {
    if (starOnly || partial) saveDeck(set.id, { front });
    // Пройденная до конца колода в следующий раз начнётся сначала.
    else saveDeck(set.id, { front, shuffled, order, idx: idx >= order.length ? 0 : idx });
  }, [set.id, front, shuffled, order, idx, starOnly, partial]);

  const go = useCallback(
    (d: number) => {
      setFlipped(false);
      setIdx((i) => Math.max(0, Math.min(order.length, i + d)));
    },
    [order.length],
  );

  const mark = useCallback(
    (ok: boolean) => {
      if (!card) return;
      actions.recordAnswer(card.id, ok);
      if (ok) setKnown((k) => k + 1);
      else setUnknown((u) => [...u, card.id]);
      go(1);
    },
    [card, go],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'SELECT') return;
      if (e.key === ' ') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === '1') mark(false);
      else if (e.key === '2') mark(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, mark]);

  // Автопрокрутка: показать сторону, перевернуть, перейти к следующей карточке.
  useEffect(() => {
    if (!auto || !card) return;
    const timer = setTimeout(() => (flipped ? go(1) : setFlipped(true)), 2600);
    return () => clearTimeout(timer);
  }, [auto, card, flipped, go]);

  const back: Side = front === 'term' ? 'def' : 'term';
  const starredCount = set.cards.filter((c) => c.starred).length;

  return (
    <div className="container narrow">
      <StudyHead
        set={set}
        mode={t('flashcards.title')}
        right={
          <span className="muted small">
            {Math.min(idx + 1, order.length)} / {order.length}
          </span>
        }
      />
      <div className="bar">
        <i style={{ '--p': order.length ? (idx / order.length) * 100 : 0 } as React.CSSProperties} />
      </div>

      <div className="row" style={{ marginBottom: 14 }}>
        <button
          className={`chip ${shuffled ? 'active' : ''}`}
          aria-pressed={shuffled}
          onClick={() => rebuild({ shuffled: !shuffled })}
        >
          {t('flashcards.shuffle')}
        </button>
        <button
          className={`chip ${starOnly ? 'active' : ''}`}
          aria-pressed={starOnly}
          disabled={!starOnly && starredCount === 0}
          title={starredCount === 0 ? t('flashcards.starFirst') : undefined}
          onClick={() => rebuild({ starOnly: !starOnly })}
        >
          {t('flashcards.starredOnly')}
        </button>
        <button
          className={`chip ${auto ? 'active' : ''}`}
          aria-pressed={auto}
          onClick={() => setAuto((a) => !a)}
        >
          <Icon name={auto ? 'pause' : 'play'} size={14} filled />
          {t('flashcards.autoplay')}
        </button>
        <button className="chip" onClick={() => setFront(back)}>
          {t(front === 'term' ? 'flashcards.front.term' : 'flashcards.front.def')}
        </button>
      </div>

      {finished || !card ? (
        <div className="panel center stack" style={{ padding: 40 }}>
          <h2 className="as-h1">{t(order.length ? 'flashcards.done' : 'flashcards.empty')}</h2>
          {order.length > 0 && (
            <p className="muted">{t('flashcards.summary', { known, unknown: unknown.length })}</p>
          )}
          <div className="row" style={{ justifyContent: 'center' }}>
            {unknown.length > 0 && (
              <button className="btn warm" onClick={() => rebuild({ ids: unknown })}>
                {t('flashcards.reviewHard', { n: unknown.length })}
              </button>
            )}
            <button className="btn" onClick={() => rebuild({ starOnly: false })}>
              {t('flashcards.restart')}
            </button>
            <Link href={`/sets/${set.id}`} className="btn primary">
              {t('common.toSet')}
            </Link>
          </div>
        </div>
      ) : (
        <>
          <button
            className={`flash ${flipped ? 'flipped' : ''}`}
            onClick={() => setFlipped((f) => !f)}
            aria-label={t('flashcards.flip')}
          >
            <div className="flash-in" key={card.id}>
              <div className="face">
                <small>{t(front === 'term' ? 'common.term' : 'common.definition')}</small>
                {card[front]}
              </div>
              <div className="face back">
                <small>{t(back === 'term' ? 'common.term' : 'common.definition')}</small>
                {card.image && <img src={card.image} alt="" referrerPolicy="no-referrer" />}
                {card[back]}
                {card.example && <span className="flash-note">{card.example}</span>}
              </div>
            </div>
          </button>

          <div className="row between" style={{ marginTop: 16 }}>
            <div className="row" style={{ gap: 0 }}>
              <button className="icon-btn" aria-label={t('flashcards.prev')} onClick={() => go(-1)} disabled={idx === 0}>
                <Icon name="left" />
              </button>
              <button className="icon-btn" aria-label={t('flashcards.skip')} onClick={() => go(1)}>
                <Icon name="right" />
              </button>
              <button
                className="icon-btn"
                aria-label={t('common.speak')}
                onClick={() => speak(card.term, set.termLang)}
              >
                <Icon name="sound" />
              </button>
              <button
                className={`icon-btn ${card.starred ? 'on' : ''}`}
                aria-label={t('flashcards.star')}
                aria-pressed={!!card.starred}
                onClick={() => actions.toggleStar(set.id, card.id)}
              >
                <Icon name="star" filled={!!card.starred} />
              </button>
            </div>
            <div className="row">
              <button className="btn warm" onClick={() => mark(false)}>
                {t('flashcards.stillLearning')}
              </button>
              <button className="btn primary" onClick={() => mark(true)}>
                {t('flashcards.know')}
              </button>
            </div>
          </div>
          <p className="muted small center" style={{ marginTop: 18 }}>
            {t('flashcards.keys')}
          </p>
        </>
      )}
    </div>
  );
}

export default function FlashcardsPage() {
  return <WithSet>{(set) => <Flashcards key={set.id} set={set} />}</WithSet>;
}
