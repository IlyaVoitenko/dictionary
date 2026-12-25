'use client';

import Link from 'next/link';
import { useState } from 'react';
import Learn from '@/components/Learn';
import { useI18n } from '@/lib/i18n';
import { DAILY_OPTIONS, getDailyNew, setDailyNew } from '@/lib/prefs';
import { dayKey, useStore } from '@/lib/store';
import { isHard, toItems } from '@/lib/study';
import type { Item, StudySet } from '@/lib/types';

/** Наборы до этого размера учатся целиком, без деления на порции. */
const SMALL = 20;

interface Props {
  set: StudySet;
  writeOnly?: boolean;
  spell?: boolean;
}

/**
 * Занятие по большому набору: сначала слова, которые пора повторить, затем
 * новые — не больше дневной нормы. Норма считается по всем наборам сразу.
 */
export default function Portion({ set, writeOnly, spell }: Props) {
  const s = useStore();
  const { t } = useI18n();
  const all = toItems(set);
  const backHref = `/sets/${set.id}`;
  // Состав занятия фиксируется при старте, иначе он менялся бы после каждого ответа.
  const [session, setSession] = useState<Item[] | null>(null);
  const [daily, setDaily] = useState(getDailyNew);

  if (all.length <= SMALL || session) {
    return (
      <Learn
        key={session ? session.map((i) => i.id).join() : set.id}
        items={session ?? all}
        pool={all}
        writeOnly={writeOnly}
        spell={spell}
        backHref={backHref}
      />
    );
  }

  const now = Date.now();
  const today = dayKey(now);
  const startedToday = Object.values(s.progress).filter((p) => p.first && dayKey(p.first) === today).length;
  const due = all.filter((i) => s.progress[i.id] && s.progress[i.id].due <= now);
  const fresh = all.filter((i) => !s.progress[i.id]);
  const hard = all.filter((i) => isHard(s.progress[i.id]));
  const quota = Math.max(0, daily - startedToday);
  const portion = fresh.slice(0, quota);
  const plan = [...due, ...portion];

  return (
    <div className="panel stack" style={{ padding: 28 }}>
      <h1>{plan.length ? t('study.portion.title') : t('study.portion.doneTitle')}</h1>
      <p className="muted">
        {plan.length
          ? t('study.portion.plan', { due: due.length, fresh: portion.length, left: fresh.length - portion.length })
          : fresh.length
            ? t('study.portion.doneText', { left: fresh.length })
            : t('study.portion.allSeen')}
      </p>

      <label className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
        <span style={{ fontWeight: 700 }}>{t('study.portion.daily')}</span>
        <select
          className="select"
          value={daily}
          onChange={(e) => {
            const n = Number(e.target.value);
            setDailyNew(n);
            setDaily(n);
          }}
        >
          {DAILY_OPTIONS.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        {startedToday > 0 && <span className="muted small">{t('study.portion.started', { n: startedToday })}</span>}
      </label>

      <div className="row" style={{ flexWrap: 'wrap' }}>
        {plan.length > 0 && (
          <button className="btn primary lg" onClick={() => setSession(plan)}>
            {t('study.portion.start', { n: plan.length })}
          </button>
        )}
        {fresh.length > portion.length && (
          <button className="btn" onClick={() => setSession(fresh.slice(portion.length, portion.length + 10))}>
            {t('study.portion.more')}
          </button>
        )}
        {hard.length > 0 && (
          <button className="btn" onClick={() => setSession(hard)}>
            {t('study.portion.hard', { n: hard.length })}
          </button>
        )}
        {plan.length === 0 && (
          <Link href={backHref} className="btn">
            {t('common.toSet')}
          </Link>
        )}
      </div>
    </div>
  );
}
