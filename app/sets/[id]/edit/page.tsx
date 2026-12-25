'use client';

import SetEditor from '@/components/SetEditor';
import WithSet from '@/components/WithSet';

export default function EditSet() {
  return <WithSet>{(set) => <SetEditor key={set.id} initial={set} />}</WithSet>;
}
