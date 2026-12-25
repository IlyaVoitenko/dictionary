'use client';

import Learn from '@/components/Learn';
import WithSet, { StudyHead } from '@/components/WithSet';
import { useI18n } from '@/lib/i18n';
import { toItems } from '@/lib/study';

export default function SpellPage() {
  const { t } = useI18n();
  return (
    <WithSet>
      {(set) => (
        <div className="container narrow">
          <StudyHead set={set} mode={t('study.mode.spell')} />
          {typeof window !== 'undefined' && !('speechSynthesis' in window) ? (
            <div className="panel center stack">
              <h2>{t('study.noSpeech.title')}</h2>
              <p className="muted">{t('study.noSpeech.text')}</p>
            </div>
          ) : (
            <Learn key={set.id} items={toItems(set)} spell backHref={`/sets/${set.id}`} />
          )}
        </div>
      )}
    </WithSet>
  );
}
