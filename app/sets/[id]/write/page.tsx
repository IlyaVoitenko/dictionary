'use client';

import Learn from '@/components/Learn';
import WithSet, { StudyHead } from '@/components/WithSet';
import { useI18n } from '@/lib/i18n';
import { toItems } from '@/lib/study';

export default function WritePage() {
  const { t } = useI18n();
  return (
    <WithSet>
      {(set) => (
        <div className="container narrow">
          <StudyHead set={set} mode={t('study.mode.write')} />
          <Learn key={set.id} items={toItems(set)} writeOnly backHref={`/sets/${set.id}`} />
        </div>
      )}
    </WithSet>
  );
}
