'use client';

import { useEffect } from 'react';
import Icon from '@/components/Icon';
import { useI18n } from '@/lib/i18n';
import { achievements } from '@/lib/insights';
import { actions, currentStreak, useStore } from '@/lib/store';

export default function Achievements() {
  const s = useStore();
  const { t, tn } = useI18n();
  const list = achievements(s);
  const doneKeys = list
    .filter((a) => a.done)
    .map((a) => `ach:${a.id}`)
    .join(',');

  // Раз пользователь открыл страницу, уведомления о новых достижениях больше не нужны.
  useEffect(() => {
    if (doneKeys) actions.markSeen(doneKeys.split(','));
  }, [doneKeys]);

  if (!s.loaded) return <div className="loading">{t('common.loading')}</div>;

  const done = list.filter((a) => a.done).length;
  const streak = currentStreak(s);
  const best = Math.max(s.streak.best, streak);

  return (
    <div className="container stack" style={{ maxWidth: 880 }}>
      <div>
        <h1>{t('achievements.title')}</h1>
        <p className="muted" style={{ marginTop: 6 }}>
          {tn('achievements.summary', streak, { done, total: list.length, best })}
        </p>
      </div>
      <div className="ach-grid">
        {list.map((a) => (
          <div key={a.id} className={`ach ${a.done ? 'done' : ''}`}>
            <span className="medal">
              <Icon name={a.id.startsWith('streak') ? 'fire' : 'star'} size={22} filled={a.done} />
            </span>
            <span className="grow">
              <b>{t(`achievements.${a.id}.title`)}</b>
              <span className="muted small">{t(`achievements.${a.id}.desc`)}</span>
              {!a.done && a.goal > 1 && (
                <>
                  <span className="meter" role="progressbar" aria-valuenow={a.value} aria-valuemax={a.goal}>
                    <i className="m-learning" style={{ width: `${(a.value / a.goal) * 100}%` }} />
                  </span>
                  <span className="muted small">
                    {t('achievements.progress', { value: a.value, goal: a.goal })}
                  </span>
                </>
              )}
              {a.done && <span className="small got">{t('achievements.earned')}</span>}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
