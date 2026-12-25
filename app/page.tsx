'use client';

import Link from 'next/link';
import { useRef } from 'react';
import Icon from '@/components/Icon';
import { actions, currentStreak, useAccount, useStore } from '@/lib/store';
import { lastStudied, setStats } from '@/lib/insights';
import { statusOf } from '@/lib/study';
import { langName } from '@/lib/types';
import { setUi, useUi } from '@/lib/ui';

const plural = (n: number, one: string, few: string, many: string) => {
  const a = n % 10;
  const b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
};

export default function Home() {
  const s = useStore();
  const acc = useAccount();
  const { query: q, folder } = useUi();
  const fileRef = useRef<HTMLInputElement>(null);

  if (!s.loaded) return <div className="loading">Загрузка…</div>;

  const now = Date.now();
  let due = 0;
  let mastered = 0;
  for (const set of s.sets) {
    for (const c of set.cards) {
      const p = s.progress[c.id];
      if (p && p.due <= now) due++;
      if (statusOf(p) === 'mastered') mastered++;
    }
  }

  const query = q.trim().toLowerCase();
  const activeFolder = s.folders.find((f) => f.id === folder);
  const sets = s.sets.filter((set) => {
    if (activeFolder && set.folderId !== activeFolder.id) return false;
    if (!query) return true;
    return (
      set.title.toLowerCase().includes(query) ||
      set.cards.some(
        (c) => c.term.toLowerCase().includes(query) || c.def.toLowerCase().includes(query),
      )
    );
  });
  const streak = currentStreak(s);

  // «Продолжить»: сначала наборы, которые изучали последними, затем остальные.
  const jump = s.sets
    .map((set) => ({ set, at: lastStudied(s, set), stats: setStats(s, set) }))
    .filter((x) => x.stats.total > 0)
    .sort((a, b) => b.at - a.at)
    .slice(0, 6);
  const started = jump.some((x) => x.at > 0);

  const download = () => {
    const blob = new Blob([actions.exportAll()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'end-words-backup.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const restore = async (file?: File) => {
    if (!file) return;
    if (!confirm('Добавить наборы и прогресс из файла к текущим?')) return;
    if (!actions.importAll(await file.text())) alert('Не удалось прочитать файл.');
  };

  const heading = query
    ? `Результаты по запросу «${q.trim()}»`
    : activeFolder
      ? activeFolder.name
      : 'Ваши наборы';

  return (
    <div className="container">
      {!query && !activeFolder && jump.length > 0 && (
        <section className="stack jump-section">
          <h2 className="home-h">{started ? 'Продолжить' : 'С чего начать'}</h2>
          <div className="jump">
            {jump.map(({ set, at, stats }) => {
              const done = stats.mastered === stats.total;
              return (
                <div key={set.id} className="jump-card">
                  <Link href={`/sets/${set.id}`} className="jump-title">
                    {set.title}
                  </Link>
                  <div className="meter big" aria-hidden>
                    <i className="m-mastered" style={{ width: `${(stats.mastered / stats.total) * 100}%` }} />
                    <i className="m-learning" style={{ width: `${(stats.learning / stats.total) * 100}%` }} />
                  </div>
                  <span className="muted small">
                    {done
                      ? 'Все слова выучены'
                      : at
                        ? `Выучено ${stats.mastered} из ${stats.total}`
                        : `${stats.total} ${plural(stats.total, 'слово', 'слова', 'слов')}, ещё не начинали`}
                  </span>
                  <Link href={`/sets/${set.id}/${done ? 'flashcards' : 'learn'}`} className="btn primary pill">
                    {done ? 'Повторить карточки' : at ? 'Продолжить' : 'Начать'}
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {!query && !activeFolder && (
        <div className={`home-top ${due > 0 ? '' : 'calm'}`}>
          <div className="review-banner">
            <div className="txt">
              <h2>{due > 0 ? `Пора повторить: ${due} ${plural(due, 'слово', 'слова', 'слов')}` : 'На сегодня повторять нечего'}</h2>
              <p className="muted small" style={{ marginTop: 4 }}>
                {due > 0
                  ? 'Пара минут сейчас — и эти слова не забудутся.'
                  : 'Откройте набор ниже и начните с карточек или заучивания.'}
              </p>
            </div>
            {due > 0 ? (
              <Link href="/review" className="btn primary">
                Начать повторение
              </Link>
            ) : (
              <Link href="/sets/new" className="btn">
                Создать набор
              </Link>
            )}
          </div>
          <div className="stats">
            <div className={`streak ${streak ? '' : 'cold'}`}>
              <span className="flame">
                <Icon name="fire" size={20} filled />
              </span>
              <span>
                <b>
                  {streak} {plural(streak, 'день', 'дня', 'дней')} подряд
                </b>
                <span className="muted small">{streak ? 'Серия продолжается' : 'Начните серию сегодня'}</span>
              </span>
            </div>
            <div className="streak cold">
              <span className="flame">
                <Icon name="star" size={20} />
              </span>
              <span>
                <b>
                  {mastered} {plural(mastered, 'слово', 'слова', 'слов')} выучено
                </b>
                <span className="muted small">Слово считается выученным после нескольких верных ответов</span>
              </span>
            </div>
          </div>
        </div>
      )}

      <div className={`stack ${query || activeFolder ? '' : 'section'}`}>
        <div className="row between">
          <h2 className="home-h">{heading}</h2>
          {activeFolder && !query && (
            <span className="row">
              <button
                className="btn sm"
                onClick={() => {
                  const name = prompt('Новое название', activeFolder.name)?.trim();
                  if (name) actions.renameFolder(activeFolder.id, name);
                }}
              >
                Переименовать
              </button>
              <button
                className="btn sm danger"
                onClick={() => {
                  if (confirm(`Удалить папку «${activeFolder.name}»? Наборы останутся в библиотеке.`)) {
                    actions.deleteFolder(activeFolder.id);
                    setUi({ folder: null });
                  }
                }}
              >
                Удалить папку
              </button>
            </span>
          )}
        </div>

        {sets.length === 0 ? (
          <div className="panel center stack">
            <p className="muted">
              {query
                ? 'Ничего не найдено. Проверьте написание или попробуйте другое слово.'
                : activeFolder
                  ? 'В этой папке пока пусто. Набор можно переместить сюда с его страницы.'
                  : 'Здесь появятся ваши наборы.'}
            </p>
            <div className="row" style={{ justifyContent: 'center' }}>
              <Link href="/sets/new" className="btn primary">
                Создать набор
              </Link>
              <Link href="/catalog" className="btn">
                Открыть каталог
              </Link>
            </div>
          </div>
        ) : (
          <div className="recents">
            {sets.map((set) => {
              const n = set.cards.length || 1;
              const m = set.cards.filter((c) => statusOf(s.progress[c.id]) === 'mastered').length;
              return (
                <Link key={set.id} href={`/sets/${set.id}`} className="recent">
                  <span className="rtile">
                    <Icon name="cards" size={22} />
                  </span>
                  <span className="txt">
                    <b>{set.title}</b>
                    <span className="muted small">
                      {set.cards.length} {plural(set.cards.length, 'слово', 'слова', 'слов')}, {langName(set.termLang)} →{' '}
                      {langName(set.defLang)}
                      {m > 0 && `, выучено ${Math.round((m / n) * 100)}%`}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {!query && (
        <div className="section row">
          <span className="muted small grow">
            {acc.user ? (
              'Наборы и прогресс синхронизируются с аккаунтом.'
            ) : (
              <>
                Данные хранятся только в этом браузере.{' '}
                <Link href="/account" style={{ color: 'var(--accent-text)', fontWeight: 700 }}>
                  Войдите
                </Link>
                , чтобы они были на всех устройствах.
              </>
            )}
          </span>
          <button className="btn sm" onClick={download}>
            Скачать копию
          </button>
          <button className="btn sm" onClick={() => fileRef.current?.click()}>
            Восстановить из копии
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              restore(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      )}
    </div>
  );
}
