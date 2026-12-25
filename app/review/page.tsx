'use client';

import Link from 'next/link';
import Icon from '@/components/Icon';
import { useState } from 'react';
import Learn from '@/components/Learn';
import { useI18n } from '@/lib/i18n';
import { useStore } from '@/lib/store';
import { isHard, toItems } from '@/lib/study';
import type { Item } from '@/lib/types';

const LIMIT = 20;

export default function Review() {
  const s = useStore();
  const { t } = useI18n();
  // Список фиксируется в начале занятия, иначе он менялся бы после каждого ответа.
  const [session, setSession] = useState<{ items: Item[]; pool: Item[] } | null>(null);

  if (!s.loaded) return <div className="loading">{t('common.loading')}</div>;

  const pool = s.sets.flatMap(toItems);
  const now = Date.now();
  const due = pool
    .filter((i) => s.progress[i.id] && s.progress[i.id].due <= now)
    .sort((a, b) => s.progress[a.id].due - s.progress[b.id].due);

  // Самые трудные — те, где ошибок больше всего.
  const hard = pool
    .filter((i) => isHard(s.progress[i.id]))
    .sort((a, b) => s.progress[b.id].wrong - s.progress[a.id].wrong);

  if (session) {
    return (
      <div className="container narrow">
        <div className="study-head">
          <span className="mode-name">{t('review.title')}</span>
          <span />
          <span className="right">
            <Link href="/" className="icon-btn bordered" aria-label={t('review.close')}>
              <Icon name="close" />
            </Link>
          </span>
        </div>
        <Learn items={session.items} pool={session.pool} backHref="/" />
      </div>
    );
  }

  return (
    <div className="container narrow">
      <div className="panel center stack" style={{ padding: 40 }}>
        <h1>{due.length ? t('review.due', { n: due.length }) : t('review.done')}</h1>
        <p className="muted">
          {due.length ? t('review.hintDue') : t('review.hintDone')}
        </p>
        <div className="row" style={{ justifyContent: 'center' }}>
          {due.length > 0 ? (
            <button
              className="btn primary lg"
              onClick={() => setSession({ items: due.slice(0, LIMIT), pool })}
            >
              {t('review.start', { n: Math.min(LIMIT, due.length) })}
            </button>
          ) : (
            <Link href="/" className="btn primary">
              {t('review.toSets')}
            </Link>
          )}
          {hard.length > 0 && (
            <button className="btn lg" onClick={() => setSession({ items: hard.slice(0, LIMIT), pool })}>
              {t('review.hard', { n: hard.length })}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
