'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import WithSet, { StudyHead } from '@/components/WithSet';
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
    const loop = (t: number) => {
      const g = game.current;
      // После сворачивания вкладки время не «догоняется» одним скачком.
      const dt = Math.min(60, t - (g.last || t));
      g.last = t;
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
        mode="Лавина"
        right={
          phase === 'play' ? (
            <span className="timer row" style={{ gap: 6, flexWrap: 'nowrap' }} aria-label={`Очки: ${g.score}, жизней: ${g.lives}`}>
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
              style={{ background: 'var(--surface)' }}
              autoFocus
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder="Введите слово и нажмите Enter"
              aria-label="Слово для падающего перевода"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button className="btn primary">Отправить</button>
          </form>
          <p className="muted small center" style={{ marginTop: 10, minHeight: 22 }} role="status">
            {missed ? (
              <>
                Упало: {missed.def} — <b>{missed.term}</b>
              </>
            ) : (
              'Переводы падают сверху. Напишите слово раньше, чем его перевод коснётся земли.'
            )}
          </p>
        </>
      ) : (
        <div className="panel center stack" style={{ padding: 40 }}>
          {phase === 'done' ? (
            <>
              <div className="score">{g.score}</div>
              <p className="muted">
                {g.score > 0 && g.score >= best ? 'Новый рекорд!' : `Ваш рекорд: ${best}`}
                {missed && (
                  <>
                    <br />
                    Последнее упавшее: {missed.def} — <b>{missed.term}</b>
                  </>
                )}
              </p>
            </>
          ) : (
            <>
              <h1>Лавина</h1>
              <p className="muted">
                Сверху падают переводы. Успейте написать слово, пока перевод не коснулся земли. Три
                промаха — и игра окончена, а скорость растёт с каждым пойманным словом.
                {best ? ` Ваш рекорд: ${best}.` : ''}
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

export default function RainPage() {
  return <WithSet>{(set) => <Rain key={set.id} set={set} />}</WithSet>;
}
