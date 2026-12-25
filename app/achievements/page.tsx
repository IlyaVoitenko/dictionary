'use client';

import { useEffect } from 'react';
import Icon from '@/components/Icon';
import { achievements, plural } from '@/lib/insights';
import { actions, currentStreak, useStore } from '@/lib/store';

export default function Achievements() {
  const s = useStore();
  const list = achievements(s);
  const doneKeys = list
    .filter((a) => a.done)
    .map((a) => `ach:${a.id}`)
    .join(',');

  // Раз пользователь открыл страницу, уведомления о новых достижениях больше не нужны.
  useEffect(() => {
    if (doneKeys) actions.markSeen(doneKeys.split(','));
  }, [doneKeys]);

  if (!s.loaded) return <div className="loading">Загрузка…</div>;

  const done = list.filter((a) => a.done).length;
  const streak = currentStreak(s);
  const best = Math.max(s.streak.best, streak);

  return (
    <div className="container stack" style={{ maxWidth: 880 }}>
      <div>
        <h1>Достижения</h1>
        <p className="muted" style={{ marginTop: 6 }}>
          Получено {done} из {list.length}. Сейчас серия {streak} {plural(streak, 'день', 'дня', 'дней')}, лучшая —{' '}
          {best}.
        </p>
      </div>
      <div className="ach-grid">
        {list.map((a) => (
          <div key={a.id} className={`ach ${a.done ? 'done' : ''}`}>
            <span className="medal">
              <Icon name={a.id.startsWith('streak') ? 'fire' : 'star'} size={22} filled={a.done} />
            </span>
            <span className="grow">
              <b>{a.title}</b>
              <span className="muted small">{a.desc}</span>
              {!a.done && a.goal > 1 && (
                <>
                  <span className="meter" role="progressbar" aria-valuenow={a.value} aria-valuemax={a.goal}>
                    <i className="m-learning" style={{ width: `${(a.value / a.goal) * 100}%` }} />
                  </span>
                  <span className="muted small">
                    {a.value} из {a.goal}
                  </span>
                </>
              )}
              {a.done && <span className="small got">Получено</span>}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
