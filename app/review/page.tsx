'use client';

import Link from 'next/link';
import Icon from '@/components/Icon';
import { useState } from 'react';
import Learn from '@/components/Learn';
import { useStore } from '@/lib/store';
import { toItems } from '@/lib/study';
import type { Item } from '@/lib/types';

const LIMIT = 20;

export default function Review() {
  const s = useStore();
  // Список фиксируется в начале занятия, иначе он менялся бы после каждого ответа.
  const [session, setSession] = useState<{ items: Item[]; pool: Item[] } | null>(null);

  if (!s.loaded) return <div className="loading">Загрузка…</div>;

  const pool = s.sets.flatMap(toItems);
  const now = Date.now();
  const due = pool
    .filter((i) => s.progress[i.id] && s.progress[i.id].due <= now)
    .sort((a, b) => s.progress[a.id].due - s.progress[b.id].due);

  if (session) {
    return (
      <div className="container narrow">
        <div className="study-head">
          <span className="mode-name">Повторение</span>
          <span />
          <span className="right">
            <Link href="/" className="icon-btn bordered" aria-label="Закрыть и вернуться на главную">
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
        <h1>{due.length ? `К повторению: ${due.length}` : 'На сегодня всё'}</h1>
        <p className="muted">
          {due.length
            ? 'Приложение само подбирает слова, которые пора освежить: чем увереннее ответ, тем реже слово возвращается.'
            : 'Слова появятся здесь, когда придёт время их освежить. А пока можно изучить новый набор.'}
        </p>
        <div className="row" style={{ justifyContent: 'center' }}>
          {due.length > 0 ? (
            <button
              className="btn primary lg"
              onClick={() => setSession({ items: due.slice(0, LIMIT), pool })}
            >
              Начать ({Math.min(LIMIT, due.length)})
            </button>
          ) : (
            <Link href="/" className="btn primary">
              К наборам
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
