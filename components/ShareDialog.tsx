'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { share, useAccount } from '@/lib/store';
import type { StudySet } from '@/lib/types';

export default function ShareDialog({ set, onClose }: { set: StudySet; onClose: () => void }) {
  const acc = useAccount();
  const [id, setId] = useState<string | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'busy'>('loading');
  const [error, setError] = useState('');
  const [note, setNote] = useState('');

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

  const run = async (call: () => ReturnType<typeof share.get>, done: string) => {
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
      <div className="panel modal stack" role="dialog" aria-label="Поделиться набором" onClick={(e) => e.stopPropagation()}>
        <h2>Поделиться набором</h2>

        {!signedIn ? (
          <>
            <p className="muted small">
              Ссылка хранится на сервере, поэтому создать её можно только из аккаунта. Открыть набор по
              ссылке сможет любой, вход ему не нужен.
            </p>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button className="btn ghost" onClick={onClose}>
                Закрыть
              </button>
              <Link href="/account" className="btn primary">
                Войти
              </Link>
            </div>
          </>
        ) : state === 'loading' ? (
          <p className="muted small">Проверяю, есть ли ссылка…</p>
        ) : (
          <>
            <p className="muted small">
              {id
                ? 'Любой, у кого есть ссылка, может открыть набор и скопировать его себе. Ваш прогресс и отметки по ссылке не видны. Если вы измените набор, обновите копию.'
                : 'По ссылке любой сможет открыть этот набор и скопировать его себе. Ваш прогресс и отметки по ссылке не видны.'}
            </p>
            {id && (
              <input
                className="input"
                readOnly
                value={url}
                aria-label="Ссылка на набор"
                onFocus={(e) => e.target.select()}
              />
            )}
            {(error || note) && (
              <div className={`feedback ${error ? 'bad' : 'ok'}`} role="status" style={{ marginTop: 0 }}>
                {error || note}
              </div>
            )}
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              {id ? (
                <>
                  <button
                    className="btn ghost"
                    disabled={state === 'busy'}
                    onClick={() => run(() => share.revoke(set.id), 'Доступ закрыт, ссылка больше не работает.')}
                  >
                    Закрыть доступ
                  </button>
                  <button
                    className="btn"
                    disabled={state === 'busy'}
                    onClick={() => run(() => share.publish(set), 'Копия по ссылке обновлена.')}
                  >
                    Обновить копию
                  </button>
                  <button
                    className="btn primary"
                    onClick={async () => {
                      await navigator.clipboard.writeText(url);
                      setError('');
                      setNote('Ссылка скопирована.');
                    }}
                  >
                    Скопировать ссылку
                  </button>
                </>
              ) : (
                <>
                  <button className="btn ghost" onClick={onClose}>
                    Закрыть
                  </button>
                  <button
                    className="btn primary"
                    disabled={state === 'busy'}
                    onClick={() => run(() => share.publish(set), 'Ссылка создана.')}
                  >
                    Создать ссылку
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
