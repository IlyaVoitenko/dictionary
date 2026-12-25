'use client';

import { useState } from 'react';
import { auth, useAccount, useStore } from '@/lib/store';

function SignIn({ signup }: { signup: boolean }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const err = await auth.submit(mode, email, password);
    setBusy(false);
    if (err) setError(err);
  };

  return (
    <div className="panel stack">
      {signup && (
        <div className="row">
          <button
            className={`chip ${mode === 'login' ? 'active' : ''}`}
            aria-pressed={mode === 'login'}
            onClick={() => setMode('login')}
          >
            Вход
          </button>
          <button
            className={`chip ${mode === 'register' ? 'active' : ''}`}
            aria-pressed={mode === 'register'}
            onClick={() => setMode('register')}
          >
            Регистрация
          </button>
        </div>
      )}
      <p className="muted small">
        {mode === 'login'
          ? 'Войдите, чтобы наборы и прогресс были одинаковыми на всех устройствах.'
          : 'Наборы и прогресс с этого устройства сохранятся в новом аккаунте.'}
      </p>
      <form className="stack" onSubmit={submit}>
        <label className="field">
          Почта
          <input
            className="input"
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="field">
          Пароль
          <input
            className="input"
            type="password"
            name="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {mode === 'register' && <span className="muted small">Не короче 8 символов.</span>}
        {error && (
          <div className="feedback bad" role="alert" style={{ marginTop: 0 }}>
            {error}
          </div>
        )}
        <button className="btn primary lg" disabled={busy}>
          {busy ? 'Секунду…' : mode === 'login' ? 'Войти' : 'Создать аккаунт'}
        </button>
      </form>
    </div>
  );
}

function Profile() {
  const acc = useAccount();
  const s = useStore();
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setPwMsg(null);
    const err = await auth.changePassword(cur, next);
    setBusy(false);
    if (err) return setPwMsg({ ok: false, text: err });
    setCur('');
    setNext('');
    setPwMsg({ ok: true, text: 'Пароль изменён. На других устройствах нужно войти заново.' });
  };

  const words = s.sets.reduce((n, x) => n + x.cards.length, 0);
  const status =
    acc.status === 'syncing'
      ? 'Синхронизация…'
      : acc.status === 'error'
        ? 'Нет связи с сервером — изменения сохранены на устройстве и отправятся позже.'
        : acc.lastSync
          ? `Синхронизировано в ${new Date(acc.lastSync).toLocaleTimeString('ru-RU', {
              hour: '2-digit',
              minute: '2-digit',
            })}`
          : 'Ожидает синхронизации';

  const logout = async () => {
    if (await auth.logout()) return;
    if (
      confirm(
        'Не удалось отправить последние изменения на сервер. Если выйти сейчас, они пропадут. Всё равно выйти?',
      )
    ) {
      await auth.logout(true);
    }
  };

  const remove = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const err = await auth.remove(password);
    setBusy(false);
    if (err) setError(err);
  };

  return (
    <>
      <div className="panel stack">
        <div>
          <span className="q-label">Вы вошли как</span>
          <h2 style={{ marginTop: 4, overflowWrap: 'anywhere' }}>{acc.user?.email}</h2>
        </div>
        <div className="row small" role="status">
          <span className={`dot ${acc.status === 'error' ? '' : 'mastered'}`} />
          {status}
        </div>
        <p className="muted small">
          Наборов: {s.sets.length}, слов: {words}. Изменения отправляются автоматически.
        </p>
        <div className="row">
          <button className="btn" disabled={acc.status === 'syncing'} onClick={() => auth.syncNow()}>
            Синхронизировать сейчас
          </button>
          <button className="btn" onClick={logout}>
            Выйти
          </button>
        </div>
      </div>

      <form className="panel stack" onSubmit={changePassword}>
        <h2>Смена пароля</h2>
        <label className="field">
          Текущий пароль
          <input
            className="input"
            type="password"
            autoComplete="current-password"
            required
            value={cur}
            onChange={(e) => setCur(e.target.value)}
          />
        </label>
        <label className="field">
          Новый пароль, не короче 8 символов
          <input
            className="input"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
        </label>
        {pwMsg && (
          <div className={`feedback ${pwMsg.ok ? 'ok' : 'bad'}`} role="status" style={{ marginTop: 0 }}>
            {pwMsg.text}
          </div>
        )}
        <div>
          <button className="btn" disabled={busy}>
            Сменить пароль
          </button>
        </div>
      </form>

      <div className="panel stack">
        <h2>Удаление аккаунта</h2>
        <p className="muted small">
          Аккаунт и его данные на сервере удалятся навсегда. Наборы останутся на этом устройстве.
        </p>
        {deleting ? (
          <form className="stack" onSubmit={remove}>
            <label className="field">
              Пароль для подтверждения
              <input
                className="input"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {error && (
              <div className="feedback bad" role="alert" style={{ marginTop: 0 }}>
                {error}
              </div>
            )}
            <div className="row">
              <button type="button" className="btn ghost" onClick={() => setDeleting(false)}>
                Отмена
              </button>
              <button className="btn danger" disabled={busy}>
                Удалить навсегда
              </button>
            </div>
          </form>
        ) : (
          <div>
            <button className="btn danger" onClick={() => setDeleting(true)}>
              Удалить аккаунт
            </button>
          </div>
        )}
      </div>
    </>
  );
}

export default function AccountPage() {
  const acc = useAccount();
  return (
    <div className="container narrow stack" style={{ maxWidth: 520 }}>
      <h1>Аккаунт</h1>
      {!acc.checked ? <div className="loading">Загрузка…</div> : acc.user ? <Profile /> : <SignIn signup={acc.signup} />}
    </div>
  );
}
