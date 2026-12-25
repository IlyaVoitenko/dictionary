'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Bell from '@/components/Bell';
import Icon from '@/components/Icon';
import { actions, useAccount, useStore } from '@/lib/store';
import { setUi, useUi } from '@/lib/ui';

const NAV = [
  { href: '/', label: 'Главная', icon: 'home' },
  { href: '/library', label: 'Библиотека', icon: 'cards' },
  { href: '/review', label: 'Повторение', icon: 'repeat' },
  { href: '/achievements', label: 'Достижения', icon: 'trophy' },
  { href: '/catalog', label: 'Каталог', icon: 'compass' },
];

/** В нижней панели телефона места меньше: каталог открывается из библиотеки и главной. */
const TABS = NAV.filter((n) => n.href !== '/catalog');

/** Страницы тренировок показываются без меню, чтобы ничто не отвлекало. */
const FOCUS = /^\/sets\/[^/]+\/(flashcards|learn|write|spell|test|match|blitz|rain)$/;

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { folders } = useStore();
  const acc = useAccount();
  const ui = useUi();


  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  if (FOCUS.test(path)) return <main className="focus">{children}</main>;

  const openFolder = (id: string | null) => {
    setUi({ folder: id, query: '' });
    if (path !== '/') router.push('/');
  };

  const newFolder = () => {
    const name = prompt('Название папки')?.trim();
    if (name) openFolder(actions.addFolder(name));
  };

  const homeActive = path === '/' && ui.folder === null;

  return (
    <div className="app">
      <aside className="side">
        <Link href="/" className="logo" onClick={() => setUi({ folder: null, query: '' })}>
          <span className="logo-mark">Ew</span>
          End Words
        </Link>
        <nav aria-label="Разделы">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`side-link ${(n.href === '/' ? homeActive : path === n.href) ? 'active' : ''}`}
              onClick={() => n.href === '/' && setUi({ folder: null })}
            >
              <Icon name={n.icon} />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="side-sep" />
        <div className="side-title">Ваши папки</div>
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
          Новая папка
        </button>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <Link href="/" className="logo" aria-label="End Words, на главную">
            <span className="logo-mark">Ew</span>
          </Link>
          <div className="search">
            <Icon name="search" size={18} />
            <input
              type="search"
              placeholder="Поиск по наборам и словам"
              aria-label="Поиск по наборам и словам"
              value={ui.query}
              onChange={(e) => {
                setUi({ query: e.target.value });
                if (path !== '/') router.push('/');
              }}
            />
          </div>
          <Link href="/sets/new" className="round-btn" aria-label="Создать набор" title="Создать набор">
            <Icon name="plus" />
          </Link>
          <Bell />
          {acc.user ? (
            <Link
              href="/account"
              className={`avatar ${acc.status === 'error' ? 'warn' : ''}`}
              title={acc.user.email}
              aria-label="Аккаунт"
            >
              {acc.user.email[0].toUpperCase()}
            </Link>
          ) : (
            <Link href="/account" className="btn sm">
              Войти
            </Link>
          )}
        </header>
        <main>{children}</main>
      </div>

      <nav className="tabbar" aria-label="Разделы">
        {TABS.map((n) => (
          <Link key={n.href} href={n.href} className={path === n.href ? 'active' : ''}>
            <Icon name={n.icon} size={22} />
            {n.label}
          </Link>
        ))}
        <Link href="/account" className={path === '/account' ? 'active' : ''}>
          <Icon name="user" size={22} />
          Аккаунт
        </Link>
      </nav>
    </div>
  );
}
