'use client';

import Learn from '@/components/Learn';
import WithSet, { StudyHead } from '@/components/WithSet';
import { toItems } from '@/lib/study';

export default function WritePage() {
  return (
    <WithSet>
      {(set) => (
        <div className="container narrow">
          <StudyHead set={set} mode="Письмо" />
          <Learn key={set.id} items={toItems(set)} writeOnly backHref={`/sets/${set.id}`} />
        </div>
      )}
    </WithSet>
  );
}
