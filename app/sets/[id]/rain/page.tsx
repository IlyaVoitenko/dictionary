'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import WithSet, { StudyHead } from '@/components/WithSet';
import { useI18n } from '@/lib/i18n';
import { actions, useStore } from '@/lib/store';
import { isCorrect, shuffle, toItems } from '@/lib/study';
import type { Item, StudySet } from '@/lib/types';

interface Drop {
  key: number;
  item: Item;
  x: number;
  y: number;
}

const LIVES = 3;

function Rain({ set }: { set: StudySet }) {
  const { t, rich } = useI18n();
  const best = useStore().scores[`rain:${set.id}`] ?? 0;
  const [items] = useState(() => toItems(set));
  const [phase, setPhase] = useState<'idle' | 'play' | 'done'>('idle');
  const [, setTick] = useState(0);
  const [input, setInput] = useState('');
  const [missed, setMissed] = useState<Item | null>(null);
  const field = useRef<HTMLDivElement>(null);
  const game = useRef({
    drops: [] as Drop[],
    queue: [] as Item[],
    last: 0,
    clock: 0,
    spawnAt: 0,
    speed: 34,
    gap: 2800,
    score: 0,
    lives: LIVES,
    seq: 0,
  });

  const start = () => {
    game.current = {
      drops: [],
      queue: [],
      last: 0,
      clock: 0,
      spawnAt: 0,
      speed: 34,
      gap: 2800,
      score: 0,
      lives: LIVES,
      seq: 0,
    };
    setInput('');
    setMissed(null);
    setPhase('play');
  };

  useEffect(() => {
    if (phase !== 'play') return;
    let raf = 0;
    const loop = (now: number) => {
      const g = game.current;
      // После сворачивания вкладки время не «догоняется» одним скачком.
      const dt = Math.min(60, now - (g.last || now));
      g.last = now;
      g.clock += dt;
      const floor = (field.current?.clientHeight ?? 420) - 44;

      for (const d of g.drops) d.y += (g.speed * dt) / 1000;
      const fallen = g.drops.filter((d) => d.y >= floor);
      if (fallen.length) {
        g.drops = g.drops.filter((d) => d.y < floor);
        g.lives -= fallen.length;
        setMissed(fallen[0].item);
      }
      if (g.clock >= g.spawnAt) {
        if (!g.queue.length) g.queue = shuffle(items);
        const item = g.queue.pop()!;
        g.drops.push({ key: g.seq++, item, x: 4 + Math.random() * 62, y: 0 });
        g.spawnAt = g.clock + g.gap;
      }
      if (g.lives <= 0) {
        actions.setScore('rain', set.id, g.score);
        setPhase('done');
        return;
      }
      setTick((x) => x + 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [phase, items, set.id]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const g = game.current;
    // Если подходит несколько слов, убираем то, что ближе к земле.
    const hit = g.drops.filter((d) => isCorrect(input, d.item.term)).sort((a, b) => b.y - a.y)[0];
    if (hit) {
      g.drops = g.drops.filter((d) => d !== hit);
      g.score++;
      g.speed += 2;
      g.gap = Math.max(1200, g.gap - 80);
      setMissed(null);
    }
    setInput('');
  };

  const g = game.current;

  return (
    <div className="container narrow">
      <StudyHead
        set={set}
        mode={t('rain.title')}
        right={
          phase === 'play' ? (
            <span className="timer row" style={{ gap: 6, flexWrap: 'nowrap' }} aria-label={t('rain.status', { score: g.score, lives: g.lives })}>
              {g.score}
              {Array.from({ length: LIVES }, (_, i) => (
                <span key={i} className={`life ${i < g.lives ? 'on' : ''}`} />
              ))}
            </span>
          ) : null
        }
      />

      {phase === 'play' ? (
        <>
          <div className="rain-field" ref={field}>
            {g.drops.map((d) => (
              <span key={d.key} className="drop" style={{ left: `${d.x}%`, transform: `translateY(${d.y}px)` }}>
                {d.item.def}
              </span>
            ))}
            <div className="ground" />
          </div>
          <form className="row" style={{ marginTop: 12 }} onSubmit={submit}>
            <input
              className="input grow"
              style={{ backgroundColor: 'var(--surface)' }}
              autoFocus
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder={t('rain.placeholder')}
              aria-label={t('rain.inputLabel')}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button className="btn primary">{t('rain.send')}</button>
          </form>
          <p className="muted small center" style={{ marginTop: 10, minHeight: 22 }} role="status">
            {missed
              ? rich('rain.missed', { b: (x) => <b>{x}</b> }, { def: missed.def, term: missed.term })
              : t('rain.hint')}
          </p>
        </>
      ) : (
        <div className="panel center stack" style={{ padding: 40 }}>
          {phase === 'done' ? (
            <>
              <div className="score">{g.score}</div>
              <p className="muted">
                {g.score > 0 && g.score >= best ? t('common.newRecord') : t('common.yourRecord', { value: best })}
                {missed && (
                  <>
                    <br />
                    {rich('rain.lastMissed', { b: (x) => <b>{x}</b> }, { def: missed.def, term: missed.term })}
                  </>
                )}
              </p>
            </>
          ) : (
            <>
              <h2 className="as-h1">{t('rain.title')}</h2>
              <p className="muted">
                {t('rain.intro')}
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

export default function RainPage() {
  return <WithSet>{(set) => <Rain key={set.id} set={set} />}</WithSet>;
}
