'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { ReactNode } from 'react';
import Icon from '@/components/Icon';
import { useStore } from '@/lib/store';
import type { StudySet } from '@/lib/types';

/** Находит набор по id из адреса и отдаёт его дочернему компоненту. */
export default function WithSet({ children }: { children: (set: StudySet) => ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const s = useStore();
  if (!s.loaded) return <div className="loading">Загрузка…</div>;
  const set = s.sets.find((x) => x.id === id);
  if (!set) {
    return (
      <div className="container narrow center stack" style={{ paddingTop: 60 }}>
        <h1>Набор не найден</h1>
        <p className="muted">Возможно, он был удалён или открыт в другом браузере.</p>
        <div>
          <Link href="/" className="btn primary">
            На главную
          </Link>
        </div>
      </div>
    );
  }
  return <>{children(set)}</>;
}

/** Шапка тренировки: режим слева, набор по центру, выход справа. */
export function StudyHead({ set, mode, right }: { set: StudySet; mode: string; right?: ReactNode }) {
  return (
    <div className="study-head">
      <span className="mode-name">{mode}</span>
      <span className="set-name">{set.title}</span>
      <span className="right">
        {right}
        <Link
          href={`/sets/${set.id}`}
          className="icon-btn bordered"
          aria-label="Закрыть и вернуться к набору"
          title="Вернуться к набору"
        >
          <Icon name="close" />
        </Link>
      </span>
    </div>
  );
}
