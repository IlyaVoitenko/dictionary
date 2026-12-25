'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import WithSet, { StudyHead } from '@/components/WithSet';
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
    const t = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(t);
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
        mode="Блиц"
        right={phase === 'play' ? <span className="timer">{Math.max(0, left)} с</span> : null}
      />

      {phase === 'play' && pair ? (
        <>
          <div className="bar">
            <i style={{ width: `${(Math.max(0, left) / ROUND) * 100}%` }} />
          </div>
          <div className={`question game-card ${flash ?? ''}`} key={score + ':' + left}>
            <span className="q-label">Это верный перевод?</span>
            <div className="q-text" style={{ marginBottom: 8 }}>
              {pair.item.term}
            </div>
            <div className="q-text muted" style={{ marginTop: 0 }}>
              {pair.shown}
            </div>
            <div className="opts plain">
              <button className="opt" onClick={() => answer(false)}>
                Нет
              </button>
              <button className="opt" onClick={() => answer(true)}>
                Да
              </button>
            </div>
          </div>
          <p className="muted small center" style={{ marginTop: 14 }}>
            Очки: <b>{score}</b>. Стрелка влево — «нет», вправо — «да». Ошибка отнимает {PENALTY} секунды.
          </p>
        </>
      ) : (
        <div className="panel center stack" style={{ padding: 40 }}>
          {phase === 'done' ? (
            <>
              <div className="score">{score}</div>
              <p className="muted">
                {score > 0 && score >= best ? 'Новый рекорд!' : `Ваш рекорд: ${best}`}
              </p>
            </>
          ) : (
            <>
              <h1>Блиц</h1>
              <p className="muted">
                За {ROUND} секунд решите как можно больше пар: верный перевод или нет. Ошибка отнимает{' '}
                {PENALTY} секунды.{best ? ` Ваш рекорд: ${best}.` : ''}
              </p>
            </>
          )}
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn primary lg" onClick={start}>
              {phase === 'done' ? 'Сыграть ещё' : 'Начать'}
            </button>
            {phase === 'done' && (
              <Link href={`/sets/${set.id}`} className="btn lg">
                К набору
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
