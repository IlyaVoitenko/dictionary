'use client';

import Learn from '@/components/Learn';
import WithSet, { StudyHead } from '@/components/WithSet';
import { toItems } from '@/lib/study';

export default function SpellPage() {
  return (
    <WithSet>
      {(set) => (
        <div className="container narrow">
          <StudyHead set={set} mode="Диктант" />
          {typeof window !== 'undefined' && !('speechSynthesis' in window) ? (
            <div className="panel center stack">
              <h2>Этот браузер не умеет озвучивать текст</h2>
              <p className="muted">Диктанту нужна озвучка слов. Откройте сайт в Chrome, Safari или Edge.</p>
            </div>
          ) : (
            <Learn key={set.id} items={toItems(set)} spell backHref={`/sets/${set.id}`} />
          )}
        </div>
      )}
    </WithSet>
  );
}
