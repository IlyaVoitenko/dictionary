'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Bell from '@/components/Bell';
import Icon from '@/components/Icon';
import LangSelect from '@/components/LangSelect';
import Logo from '@/components/Logo';
import { ReminderSync } from '@/components/ReminderSetting';
import { useI18n } from '@/lib/i18n';
import { actions, useAccount, useStore } from '@/lib/store';
import { setUi, useUi } from '@/lib/ui';

const NAV = [
  { href: '/', label: 'shell.nav.home', icon: 'home' },
  { href: '/library', label: 'shell.nav.library', icon: 'cards' },
  { href: '/review', label: 'shell.nav.review', icon: 'repeat' },
  { href: '/achievements', label: 'shell.nav.achievements', icon: 'trophy' },
  { href: '/catalog', label: 'shell.nav.catalog', icon: 'compass' },
] as const;

/** Страницы тренировок показываются без меню, чтобы ничто не отвлекало. */
const FOCUS = /^\/sets\/[^/]+\/(flashcards|learn|write|spell|test|match|blitz|rain)$/;

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { folders } = useStore();
  const acc = useAccount();
  const ui = useUi();
  const { t } = useI18n();
  // На телефоне боковое меню выезжает слева по кнопке в шапке.
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menu]);

  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  // Заголовок вкладки повторяет заголовок экрана, а после перехода фокус
  // встаёт на содержимое — иначе программа чтения не узнаёт о смене экрана.
  const firstView = useRef(true);
  useEffect(() => {
    const main = document.querySelector('main');
    if (!main) return;
    const apply = () => {
      const name = main.querySelector('h1')?.textContent?.trim();
      const title = name && name !== 'End Words' ? `${name} · End Words` : 'End Words';
      if (document.title !== title) document.title = title;
    };
    apply();
    const watch = new MutationObserver(apply);
    watch.observe(main, { childList: true, subtree: true, characterData: true });
    // Next после перехода сам ставит общий заголовок — возвращаем свой.
    watch.observe(document.head, { childList: true, subtree: true, characterData: true });
    if (firstView.current) firstView.current = false;
    else if (!main.contains(document.activeElement)) main.focus({ preventScroll: true });
    return () => watch.disconnect();
  }, [path]);

  if (FOCUS.test(path)) {
    return (
      <main id="main" tabIndex={-1} className="focus">
        {children}
      </main>
    );
  }

  const openFolder = (id: string | null) => {
    setUi({ folder: id, query: '' });
    if (path !== '/') router.push('/');
  };

  const newFolder = () => {
    const name = prompt(t('shell.folderPrompt'))?.trim();
    if (name) openFolder(actions.addFolder(name));
  };

  const homeActive = path === '/' && ui.folder === null;

  return (
    <div className={`app ${menu ? 'menu-open' : ''}`}>
      <a href="#main" className="skip-link">
        {t('shell.skip')}
      </a>
      <div className="side-back" onClick={() => setMenu(false)} />
      <ReminderSync />
      {/* Любое нажатие внутри меню — это переход, поэтому оно закрывается. */}
      <aside className="side" onClick={() => setMenu(false)}>
        <div className="side-head">
          <button className="icon-btn menu-btn" aria-label={t('shell.menu.close')}>
            <Icon name="menu" size={24} />
          </button>
          <Link href="/" className="logo" onClick={() => setUi({ folder: null, query: '' })}>
            <Logo />
            End Words
          </Link>
        </div>
        <nav aria-label={t('shell.nav.label')}>
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`side-link ${(n.href === '/' ? homeActive : path === n.href) ? 'active' : ''}`}
              onClick={() => n.href === '/' && setUi({ folder: null })}
            >
              <Icon name={n.icon} />
              {t(n.label)}
            </Link>
          ))}
        </nav>
        <div className="side-sep" />
        <div className="side-title">{t('shell.folders')}</div>
        {folders.map((f) => (
          <button
            key={f.id}
            className={`side-link ${path === '/' && ui.folder === f.id ? 'active' : ''}`}
            onClick={() => openFolder(f.id)}
          >
            <Icon name="folder" />
            <span className="name">{f.name}</span>
          </button>
        ))}
        <button className="side-link" onClick={newFolder}>
          <Icon name="plus" />
          {t('shell.newFolder')}
        </button>
        <div className="side-sep only-mobile" />
        <Link href="/account" className={`side-link only-mobile ${path === '/account' ? 'active' : ''}`}>
          <Icon name="user" />
          {t('shell.account')}
        </Link>
        {/* Выбор языка не должен закрывать меню, поэтому нажатие дальше не идёт. */}
        <div className="side-foot" onClick={(e) => e.stopPropagation()}>
          <Icon name="globe" size={18} />
          <LangSelect />
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <button
            className="icon-btn menu-btn"
            aria-label={t('shell.menu.open')}
            aria-expanded={menu}
            onClick={() => setMenu(true)}
          >
            <Icon name="menu" size={24} />
          </button>
          <Link href="/" className="logo" aria-label={t('shell.logoHome')}>
            <Logo />
          </Link>
          <div className="search">
            <Icon name="search" size={18} />
            <input
              type="search"
              placeholder={t('shell.search')}
              aria-label={t('shell.search')}
              value={ui.query}
              onChange={(e) => {
                setUi({ query: e.target.value });
                if (path !== '/') router.push('/');
              }}
            />
          </div>
          <Link
            // Из открытой папки новый набор создаётся сразу в ней.
            href={path === '/' && ui.folder ? `/sets/new?folder=${ui.folder}` : '/sets/new'}
            className="round-btn" aria-label={t('common.createSet')} title={t('common.createSet')}>
            <Icon name="plus" />
          </Link>
          <Bell />
          {acc.user ? (
            <Link
              href="/account"
              className={`avatar ${acc.status === 'error' ? 'warn' : ''}`}
              title={acc.user.email}
              aria-label={t('shell.account')}
            >
              {acc.user.email[0].toUpperCase()}
            </Link>
          ) : (
            <Link href="/account" className="btn sm">
              {t('common.signIn')}
            </Link>
          )}
        </header>
        <main id="main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
