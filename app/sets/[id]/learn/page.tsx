'use client';

import Portion from '@/components/Portion';
import WithSet, { StudyHead } from '@/components/WithSet';
import { useI18n } from '@/lib/i18n';

export default function LearnPage() {
  const { t } = useI18n();
  return (
    <WithSet>
      {(set) => (
        <div className="container narrow">
          <StudyHead set={set} mode={t('study.mode.learn')} />
          <Portion key={set.id} set={set} />
        </div>
      )}
    </WithSet>
  );
}
