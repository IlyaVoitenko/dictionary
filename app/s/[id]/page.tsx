'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { words } from '@/lib/insights';
import { actions, share, useStore, type SharedSet } from '@/lib/store';
import { langName } from '@/lib/types';

export default function SharedPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { loaded } = useStore();
  const [set, setSet] = useState<SharedSet | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    share.open(id).then((r) => {
      if (!alive) return;
      if (r.set) setSet(r.set);
      else setError(r.error ?? 'Не получилось открыть ссылку.');
    });
    return () => {
      alive = false;
    };
  }, [id]);

  if (error) {
    return (
      <div className="container narrow center stack" style={{ paddingTop: 60 }}>
        <h1>Набор не открылся</h1>
        <p className="muted">{error}</p>
        <div>
          <Link href="/" className="btn primary">
            На главную
          </Link>
        </div>
      </div>
    );
  }
  if (!set) return <div className="loading">Загрузка…</div>;

  return (
    <div className="container stack" style={{ maxWidth: 880 }}>
      <div className="row between">
        <div>
          <h1>{set.title}</h1>
          <p className="muted small" style={{ marginTop: 6 }}>
            {set.description && <>{set.description} </>}
            {langName(set.termLang)} → {langName(set.defLang)}, {words(set.cards.length)}
          </p>
        </div>
        <button
          className="btn primary lg"
          disabled={!loaded}
          onClick={() => router.push(`/sets/${actions.addSharedSet(set)}`)}
        >
          Добавить в мои наборы
        </button>
      </div>
      <p className="muted small">
        Этим набором с вами поделились по ссылке. После добавления у вас будет своя копия: её можно
        учить и менять, на исходный набор это не повлияет.
      </p>
      {set.cards.map((c, i) => (
        <div key={i} className="term-row">
          <span className="t">{c.term}</span>
          <span className="d">{c.def}</span>
        </div>
      ))}
    </div>
  );
}
