'use client';

import Learn from '@/components/Learn';
import WithSet, { StudyHead } from '@/components/WithSet';
import { useI18n } from '@/lib/i18n';
import { toItems } from '@/lib/study';

export default function LearnPage() {
  const { t } = useI18n();
  return (
    <WithSet>
      {(set) => (
        <div className="container narrow">
          <StudyHead set={set} mode={t('study.mode.learn')} />
          <Learn key={set.id} items={toItems(set)} backHref={`/sets/${set.id}`} />
        </div>
      )}
    </WithSet>
  );
}
