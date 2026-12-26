'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import WithSet, { StudyHead } from '@/components/WithSet';
import { useI18n } from '@/lib/i18n';
import { actions, useStore } from '@/lib/store';
import { formatTime, shuffle } from '@/lib/study';
import type { StudySet } from '@/lib/types';

interface Tile {
  key: string;
  cardId: string;
  text: string;
}

const PAIRS = 6;
const PENALTY = 1000;

function Match({ set }: { set: StudySet }) {
  const { t } = useI18n();
  const best = useStore().best[set.id];
  const [tiles, setTiles] = useState<Tile[] | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [gone, setGone] = useState<string[]>([]);
  const [miss, setMiss] = useState<string[]>([]);
  const [startAt, setStartAt] = useState(0);
  const [penalty, setPenalty] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<number | null>(null);

  const start = () => {
    const picked = shuffle(set.cards).slice(0, PAIRS);
    setTiles(
      shuffle(
        picked.flatMap((c) => [
          { key: c.id + ':t', cardId: c.id, text: c.term },
          { key: c.id + ':d', cardId: c.id, text: c.def },
        ]),
      ),
    );
    setSel(null);
    setGone([]);
    setMiss([]);
    setPenalty(0);
    setElapsed(0);
    setResult(null);
    setStartAt(Date.now());
  };

  const running = tiles !== null && result === null;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setElapsed(Date.now() - startAt), 100);
    return () => clearInterval(timer);
  }, [running, startAt]);

  const pick = (tile: Tile) => {
    if (!tiles || miss.length) return;
    if (sel === null) return setSel(tile.key);
    if (sel === tile.key) return setSel(null);
    const first = tiles.find((x) => x.key === sel)!;
    setSel(null);
    if (first.cardId === tile.cardId) {
      const nextGone = [...gone, first.key, tile.key];
      setGone(nextGone);
      if (nextGone.length === tiles.length) {
        const total = Date.now() - startAt + penalty;
        setResult(total);
        actions.setBest(set.id, total);
      }
    } else {
      setMiss([first.key, tile.key]);
      setPenalty((p) => p + PENALTY);
      setTimeout(() => setMiss([]), 400);
    }
  };

  return (
    <div className="container">
      <StudyHead
        set={set}
        mode={t('match.title')}
        right={running ? <span className="timer">{formatTime(elapsed + penalty)}</span> : null}
      />

      {tiles === null || result !== null ? (
        <div className="panel center stack" style={{ padding: 40, maxWidth: 560, margin: '0 auto' }}>
          {result !== null ? (
            <>
              <div className="score">{formatTime(result)}</div>
              <p className="muted">
                {best === result ? t('common.newRecord') : best ? t('common.yourRecord', { value: formatTime(best) }) : ''}
              </p>
            </>
          ) : (
            <>
              <h2 className="as-h1">{t('match.intro.title')}</h2>
              <p className="muted">
                {t('match.intro.text')}
                {best ? ` ${t('common.yourRecord', { value: formatTime(best) })}.` : ''}
              </p>
            </>
          )}
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn primary lg" onClick={start}>
              {t(result !== null ? 'common.playAgain' : 'common.start')}
            </button>
            {result !== null && (
              <Link href={`/sets/${set.id}`} className="btn lg">
                {t('common.toSet')}
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="tiles">
          {tiles.map((x) => (
            <button
              key={x.key}
              className={`tile ${sel === x.key ? 'sel' : ''} ${gone.includes(x.key) ? 'gone' : ''} ${
                miss.includes(x.key) ? 'miss' : ''
              }`}
              aria-pressed={sel === x.key}
              onClick={() => pick(x)}
            >
              {x.text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MatchPage() {
  return <WithSet>{(set) => <Match key={set.id} set={set} />}</WithSet>;
}
