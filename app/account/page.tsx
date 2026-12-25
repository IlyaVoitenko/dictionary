'use client';

import LangSelect from '@/components/LangSelect';
import ReminderSetting from '@/components/ReminderSetting';
import { useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { auth, useAccount, useStore } from '@/lib/store';

function SignIn({ signup }: { signup: boolean }) {
  const { t, tErr } = useI18n();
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
            {t('account.tab.login')}
          </button>
          <button
            className={`chip ${mode === 'register' ? 'active' : ''}`}
            aria-pressed={mode === 'register'}
            onClick={() => setMode('register')}
          >
            {t('account.tab.register')}
          </button>
        </div>
      )}
      <p className="muted small">
        {mode === 'login' ? t('account.hint.login') : t('account.hint.register')}
      </p>
      <form className="stack" onSubmit={submit}>
        <label className="field">
          {t('account.email')}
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
          {t('account.password')}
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
        {mode === 'register' && <span className="muted small">{t('account.passwordMin')}</span>}
        {error && (
          <div className="feedback bad" role="alert" style={{ marginTop: 0 }}>
            {tErr(error)}
          </div>
        )}
        <button className="btn primary lg" disabled={busy}>
          {busy ? t('account.wait') : mode === 'login' ? t('common.signIn') : t('account.create')}
        </button>
      </form>
    </div>
  );
}

function Profile() {
  const acc = useAccount();
  const s = useStore();
  const { t, tErr, lang } = useI18n();
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; code?: string } | null>(null);

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setPwMsg(null);
    const err = await auth.changePassword(cur, next);
    setBusy(false);
    if (err) return setPwMsg({ ok: false, code: err });
    setCur('');
    setNext('');
    setPwMsg({ ok: true });
  };

  const words = s.sets.reduce((n, x) => n + x.cards.length, 0);
  const status =
    acc.status === 'syncing'
      ? t('account.status.syncing')
      : acc.status === 'error'
        ? t('account.status.error')
        : acc.lastSync
          ? t('account.status.synced', {
              time: new Date(acc.lastSync).toLocaleTimeString(lang, {
                hour: '2-digit',
                minute: '2-digit',
              }),
            })
          : t('account.status.pending');

  const logout = async () => {
    if (await auth.logout()) return;
    if (confirm(t('account.signOutConfirm'))) {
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
          <span className="q-label">{t('account.signedInAs')}</span>
          <h2 style={{ marginTop: 4, overflowWrap: 'anywhere' }}>{acc.user?.email}</h2>
        </div>
        <div className="row small" role="status">
          <span className={`dot ${acc.status === 'error' ? '' : 'mastered'}`} />
          {status}
        </div>
        <p className="muted small">
          {t('account.summary', { sets: s.sets.length, words })}
        </p>
        <div className="row">
          <button className="btn" disabled={acc.status === 'syncing'} onClick={() => auth.syncNow()}>
            {t('account.syncNow')}
          </button>
          <button className="btn" onClick={logout}>
            {t('account.signOut')}
          </button>
        </div>
      </div>

      <form className="panel stack" onSubmit={changePassword}>
        <h2>{t('account.pw.title')}</h2>
        <label className="field">
          {t('account.pw.current')}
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
          {t('account.pw.new')}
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
            {pwMsg.ok ? t('account.pw.done') : tErr(pwMsg.code)}
          </div>
        )}
        <div>
          <button className="btn" disabled={busy}>
            {t('account.pw.submit')}
          </button>
        </div>
      </form>

      <div className="panel stack">
        <h2>{t('account.delete.title')}</h2>
        <p className="muted small">
          {t('account.delete.hint')}
        </p>
        {deleting ? (
          <form className="stack" onSubmit={remove}>
            <label className="field">
              {t('account.delete.password')}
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
                {tErr(error)}
              </div>
            )}
            <div className="row">
              <button type="button" className="btn ghost" onClick={() => setDeleting(false)}>
                {t('common.cancel')}
              </button>
              <button className="btn danger" disabled={busy}>
                {t('account.delete.confirm')}
              </button>
            </div>
          </form>
        ) : (
          <div>
            <button className="btn danger" onClick={() => setDeleting(true)}>
              {t('account.delete.button')}
            </button>
          </div>
        )}
      </div>
    </>
  );
}

export default function AccountPage() {
  const acc = useAccount();
  const { t } = useI18n();
  return (
    <div className="container narrow stack" style={{ maxWidth: 520 }}>
      <h1>{t('account.title')}</h1>
      <div className="panel row between">
        <label htmlFor="ui-lang" style={{ fontWeight: 700 }}>
          {t('common.languageHint')}
        </label>
        <LangSelect id="ui-lang" />
      </div>
      <ReminderSetting />
      {!acc.checked ? <div className="loading">{t('common.loading')}</div> : acc.user ? <Profile /> : <SignIn signup={acc.signup} />}
    </div>
  );
}
