'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { ReactNode } from 'react';
import Icon from '@/components/Icon';
import { useI18n } from '@/lib/i18n';
import { useStore } from '@/lib/store';
import type { StudySet } from '@/lib/types';

/** Находит набор по id из адреса и отдаёт его дочернему компоненту. */
export default function WithSet({ children }: { children: (set: StudySet) => ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const s = useStore();
  const { t } = useI18n();
  if (!s.loaded) return <div className="loading">{t('common.loading')}</div>;
  const set = s.sets.find((x) => x.id === id);
  if (!set) {
    return (
      <div className="container narrow center stack" style={{ paddingTop: 60 }}>
        <h1>{t('shell.setMissing.title')}</h1>
        <p className="muted">{t('shell.setMissing.text')}</p>
        <div>
          <Link href="/" className="btn primary">
            {t('common.toHome')}
          </Link>
        </div>
      </div>
    );
  }
  return <>{children(set)}</>;
}

/** Шапка тренировки: режим слева, набор по центру, выход справа. */
export function StudyHead({ set, mode, right }: { set: StudySet; mode: string; right?: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="study-head">
      <span className="mode-name">{mode}</span>
      <span className="set-name">{set.title}</span>
      <span className="right">
        {right}
        <Link
          href={`/sets/${set.id}`}
          className="icon-btn bordered"
          aria-label={t('shell.study.closeLabel')}
          title={t('shell.study.close')}
        >
          <Icon name="close" />
        </Link>
      </span>
    </div>
  );
}
