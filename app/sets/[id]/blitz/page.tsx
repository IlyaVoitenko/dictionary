'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import WithSet, { StudyHead } from '@/components/WithSet';
import { useI18n } from '@/lib/i18n';
import { actions, useStore } from '@/lib/store';
import { distractors, toItems } from '@/lib/study';
import type { Item, StudySet } from '@/lib/types';

const ROUND = 60;
const PENALTY = 3;

interface Pair {
  item: Item;
  shown: string;
  truth: boolean;
}

function makePair(items: Item[], prev?: Item): Pair {
  let item = items[Math.floor(Math.random() * items.length)];
  if (items.length > 1) {
    while (item === prev) item = items[Math.floor(Math.random() * items.length)];
  }
  const wrong = distractors(item, items, 'def', 1)[0];
  const truth = !wrong || Math.random() < 0.5;
  return { item, shown: truth ? item.def : wrong, truth };
}

function Blitz({ set }: { set: StudySet }) {
  const { t, tn, rich } = useI18n();
  const best = useStore().scores[`blitz:${set.id}`] ?? 0;
  const [items] = useState(() => toItems(set));
  const [phase, setPhase] = useState<'idle' | 'play' | 'done'>('idle');
  const [left, setLeft] = useState(ROUND);
  const [score, setScore] = useState(0);
  const [pair, setPair] = useState<Pair | null>(null);
  const [flash, setFlash] = useState<'ok' | 'bad' | null>(null);

  const start = () => {
    setScore(0);
    setLeft(ROUND);
    setPair(makePair(items));
    setFlash(null);
    setPhase('play');
  };

  useEffect(() => {
    if (phase !== 'play') return;
    const timer = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === 'play' && left <= 0) {
      setPhase('done');
      actions.setScore('blitz', set.id, score);
    }
  }, [phase, left, score, set.id]);

  const answer = useCallback(
    (yes: boolean) => {
      if (phase !== 'play' || !pair) return;
      const ok = yes === pair.truth;
      if (ok) setScore((s) => s + 1);
      else setLeft((l) => l - PENALTY);
      setFlash(ok ? 'ok' : 'bad');
      setPair(makePair(items, pair.item));
    },
    [phase, pair, items],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') answer(true);
      else if (e.key === 'ArrowLeft') answer(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [answer]);

  return (
    <div className="container narrow">
      <StudyHead
        set={set}
        mode={t('blitz.title')}
        right={phase === 'play' ? <span className="timer">{t('common.secondsShort', { n: Math.max(0, left) })}</span> : null}
      />

      {phase === 'play' && pair ? (
        <>
          <div className="bar">
            <i style={{ '--p': (Math.max(0, left) / ROUND) * 100 } as React.CSSProperties} />
          </div>
          <div className={`question game-card ${flash ?? ''}`} key={score + ':' + left}>
            <span className="q-label">{t('blitz.question')}</span>
            <div className="q-text" style={{ marginBottom: 8 }}>
              {pair.item.term}
            </div>
            <div className="q-text muted" style={{ marginTop: 0 }}>
              {pair.shown}
            </div>
            <div className="opts plain">
              <button className="opt" onClick={() => answer(false)}>
                {t('blitz.no')}
              </button>
              <button className="opt" onClick={() => answer(true)}>
                {t('blitz.yes')}
              </button>
            </div>
          </div>
          <p className="muted small center" style={{ marginTop: 14 }}>
            {rich('blitz.score', { b: (x) => <b>{x}</b> }, { score })} {t('blitz.keys')} {tn('blitz.penalty', PENALTY)}
          </p>
        </>
      ) : (
        <div className="panel center stack" style={{ padding: 40 }}>
          {phase === 'done' ? (
            <>
              <div className="score">{score}</div>
              <p className="muted">
                {score > 0 && score >= best ? t('common.newRecord') : t('common.yourRecord', { value: best })}
              </p>
            </>
          ) : (
            <>
              <h2 className="as-h1">{t('blitz.title')}</h2>
              <p className="muted">
                {tn('blitz.intro', ROUND)} {tn('blitz.penalty', PENALTY)}
                {best ? ` ${t('common.yourRecord', { value: best })}.` : ''}
              </p>
            </>
          )}
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn primary lg" onClick={start}>
              {t(phase === 'done' ? 'common.playAgain' : 'common.start')}
            </button>
            {phase === 'done' && (
              <Link href={`/sets/${set.id}`} className="btn lg">
                {t('common.toSet')}
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function BlitzPage() {
  return <WithSet>{(set) => <Blitz key={set.id} set={set} />}</WithSet>;
}
