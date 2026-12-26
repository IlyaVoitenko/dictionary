'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useI18n, type Key } from '@/lib/i18n';
import { share, useAccount } from '@/lib/store';
import type { StudySet } from '@/lib/types';

export default function ShareDialog({ set, onClose }: { set: StudySet; onClose: () => void }) {
  const acc = useAccount();
  const { t, tErr } = useI18n();
  const [id, setId] = useState<string | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'busy'>('loading');
  // error — код ошибки, note — ключ словаря: переводятся при выводе.
  const [error, setError] = useState('');
  const [note, setNote] = useState<Key | ''>('');

  const signedIn = !!acc.user;

  useEffect(() => {
    if (!signedIn) return;
    let alive = true;
    share.get(set.id).then((r) => {
      if (!alive) return;
      setId(r.id);
      setError(r.error ?? '');
      setState('ready');
    });
    return () => {
      alive = false;
    };
  }, [signedIn, set.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const url = id ? `${window.location.origin}/s/${id}` : '';

  const run = async (call: () => ReturnType<typeof share.get>, done: Key) => {
    setState('busy');
    setError('');
    setNote('');
    const r = await call();
    setState('ready');
    if (r.error) return setError(r.error);
    setId(r.id);
    setNote(done);
  };

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="panel modal stack" role="dialog" aria-modal="true" aria-label={t('share.title')} onClick={(e) => e.stopPropagation()}>
        <h2>{t('share.title')}</h2>

        {!signedIn ? (
          <>
            <p className="muted small">
              {t('share.signedOut')}
            </p>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button className="btn ghost" onClick={onClose}>
                {t('common.close')}
              </button>
              <Link href="/account" className="btn primary">
                {t('common.signIn')}
              </Link>
            </div>
          </>
        ) : state === 'loading' ? (
          <p className="muted small">{t('share.checking')}</p>
        ) : (
          <>
            <p className="muted small">
              {id ? t('share.hintShared') : t('share.hintNew')}
            </p>
            {id && (
              <input
                className="input"
                readOnly
                value={url}
                aria-label={t('share.linkLabel')}
                onFocus={(e) => e.target.select()}
              />
            )}
            {(error || note) && (
              <div className={`feedback ${error ? 'bad' : 'ok'}`} role="status" style={{ marginTop: 0 }}>
                {error ? tErr(error) : note && t(note)}
              </div>
            )}
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              {id ? (
                <>
                  <button
                    className="btn ghost"
                    disabled={state === 'busy'}
                    onClick={() => run(() => share.revoke(set.id), 'share.revoked')}
                  >
                    {t('share.revoke')}
                  </button>
                  <button
                    className="btn"
                    disabled={state === 'busy'}
                    onClick={() => run(() => share.publish(set), 'share.updated')}
                  >
                    {t('share.update')}
                  </button>
                  <button
                    className="btn primary"
                    onClick={async () => {
                      await navigator.clipboard.writeText(url);
                      setError('');
                      setNote('share.copied');
                    }}
                  >
                    {t('share.copyLink')}
                  </button>
                </>
              ) : (
                <>
                  <button className="btn ghost" onClick={onClose}>
                    {t('common.close')}
                  </button>
                  <button
                    className="btn primary"
                    disabled={state === 'busy'}
                    onClick={() => run(() => share.publish(set), 'share.created')}
                  >
                    {t('share.create')}
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
