'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { actions, share, useStore, type SharedSet } from '@/lib/store';

export default function SharedPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { loaded } = useStore();
  const { t, tn, tErr, langName } = useI18n();
  const [set, setSet] = useState<SharedSet | null>(null);
  // Код ошибки; текст подставляется при выводе.
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    share.open(id).then((r) => {
      if (!alive) return;
      if (r.set) setSet(r.set);
      else setError(r.error ?? 'generic');
    });
    return () => {
      alive = false;
    };
  }, [id]);

  if (error) {
    return (
      <div className="container narrow center stack" style={{ paddingTop: 60 }}>
        <h1>{t('share.page.failed')}</h1>
        <p className="muted">{tErr(error)}</p>
        <div>
          <Link href="/" className="btn primary">
            {t('common.toHome')}
          </Link>
        </div>
      </div>
    );
  }
  if (!set) return <div className="loading">{t('common.loading')}</div>;

  return (
    <div className="container stack" style={{ maxWidth: 880 }}>
      <div className="row between">
        <div>
          <h1>{set.title}</h1>
          <p className="muted small" style={{ marginTop: 6 }}>
            {set.description && <>{set.description} </>}
            {t('share.page.meta', {
              from: langName(set.termLang),
              to: langName(set.defLang),
              words: tn('common.words', set.cards.length),
            })}
          </p>
        </div>
        <button
          className="btn primary lg"
          disabled={!loaded}
          onClick={() => router.push(`/sets/${actions.addSharedSet(set)}`)}
        >
          {t('share.page.add')}
        </button>
      </div>
      <p className="muted small">
        {t('share.page.note')}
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
