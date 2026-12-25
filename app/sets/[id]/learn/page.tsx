'use client';

import Learn from '@/components/Learn';
import WithSet, { StudyHead } from '@/components/WithSet';
import { toItems } from '@/lib/study';

export default function LearnPage() {
  return (
    <WithSet>
      {(set) => (
        <div className="container narrow">
          <StudyHead set={set} mode="Заучивание" />
          <Learn key={set.id} items={toItems(set)} backHref={`/sets/${set.id}`} />
        </div>
      )}
    </WithSet>
  );
}
