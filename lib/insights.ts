import { currentStreak, dayKey, type Account, type State } from './store';
import { statusOf } from './study';
import type { StudySet } from './types';

const DAY = 86_400_000;

export const plural = (n: number, one: string, few: string, many: string) => {
  const a = n % 10;
  const b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
};

export const words = (n: number) => `${n} ${plural(n, 'слово', 'слова', 'слов')}`;

/** Когда набор изучали в последний раз (0 — ни разу). */
export function lastStudied(s: State, set: StudySet): number {
  let t = 0;
  for (const c of set.cards) t = Math.max(t, s.progress[c.id]?.last ?? 0);
  return t;
}

export function setStats(s: State, set: StudySet) {
  let mastered = 0;
  let learning = 0;
  for (const c of set.cards) {
    const st = statusOf(s.progress[c.id]);
    if (st === 'mastered') mastered++;
    else if (st === 'learning') learning++;
  }
  return { mastered, learning, total: set.cards.length };
}

export function dueCount(s: State): number {
  const now = Date.now();
  let due = 0;
  for (const set of s.sets) {
    for (const c of set.cards) {
      const p = s.progress[c.id];
      if (p && p.due <= now) due++;
    }
  }
  return due;
}

// ---------- достижения ----------

export interface Achievement {
  id: string;
  title: string;
  desc: string;
  value: number;
  goal: number;
  done: boolean;
}

export function achievements(s: State): Achievement[] {
  let mastered = 0;
  let answers = 0;
  for (const set of s.sets) {
    for (const c of set.cards) {
      const p = s.progress[c.id];
      if (!p) continue;
      answers += p.correct + p.wrong;
      if (statusOf(p) === 'mastered') mastered++;
    }
  }
  const streak = Math.max(s.streak.best, currentStreak(s));
  const ownSets = s.sets.filter((x) => !x.source).length;
  const matchTimes = Object.values(s.best);
  const fastMatch = matchTimes.length ? Math.min(...matchTimes) : Infinity;
  const top = (game: string) =>
    Math.max(0, ...Object.entries(s.scores).filter(([k]) => k.startsWith(`${game}:`)).map(([, v]) => v));

  const make = (id: string, title: string, desc: string, value: number, goal: number): Achievement => ({
    id,
    title,
    desc,
    value: Math.min(value, goal),
    goal,
    done: value >= goal,
  });

  return [
    make('streak-3', 'Три дня подряд', 'Занимайтесь три дня без пропусков', streak, 3),
    make('streak-7', 'Неделя без пропусков', 'Семь дней занятий подряд', streak, 7),
    make('streak-30', 'Месяц без пропусков', 'Тридцать дней занятий подряд', streak, 30),
    make('words-10', 'Первые десять', 'Выучите 10 слов', mastered, 10),
    make('words-50', 'Полсотни', 'Выучите 50 слов', mastered, 50),
    make('words-100', 'Сотня', 'Выучите 100 слов', mastered, 100),
    make('words-500', 'Словарный запас', 'Выучите 500 слов', mastered, 500),
    make('answers-100', 'Разминка', 'Дайте 100 ответов в тренировках', answers, 100),
    make('answers-1000', 'Марафон', 'Дайте 1000 ответов в тренировках', answers, 1000),
    make('sets-1', 'Свой набор', 'Создайте первый собственный набор', ownSets, 1),
    make('sets-5', 'Коллекция', 'Создайте пять собственных наборов', ownSets, 5),
    make('match-30', 'Быстрые пары', 'Пройдите «Подбор» быстрее 30 секунд', fastMatch < 30_000 ? 1 : 0, 1),
    make('blitz-20', 'Молниеносно', 'Наберите 20 очков в «Блице»', top('blitz'), 20),
    make('rain-15', 'Под лавиной', 'Поймайте 15 слов в «Лавине»', top('rain'), 15),
  ];
}

// ---------- уведомления ----------

export interface Note {
  key: string;
  text: string;
  href: string;
}

/** Актуальные уведомления. Просмотренные достижения в список не попадают. */
export function notes(s: State, acc: Account): Note[] {
  if (!s.loaded) return [];
  const now = Date.now();
  const today = dayKey(now);
  const out: Note[] = [];

  const due = dueCount(s);
  if (due > 0) {
    out.push({ key: `due:${today}`, text: `Пора повторить: ${words(due)}`, href: '/review' });
  }
  if (s.streak.count > 0 && s.streak.last === dayKey(now - DAY)) {
    out.push({
      key: `streak:${today}`,
      text: `Серия ${s.streak.count} ${plural(s.streak.count, 'день', 'дня', 'дней')}: позанимайтесь сегодня, чтобы она не прервалась`,
      href: due > 0 ? '/review' : '/library',
    });
  }
  for (const a of achievements(s)) {
    if (a.done && !s.seen.includes(`ach:${a.id}`)) {
      out.push({ key: `ach:${a.id}`, text: `Новое достижение: «${a.title}»`, href: '/achievements' });
    }
  }
  if (acc.status === 'error') {
    out.push({
      key: `sync:${today}`,
      text: 'Нет связи с сервером. Изменения сохранены на устройстве и отправятся позже',
      href: '/account',
    });
  }
  if (acc.checked && !acc.user && !s.seen.includes('guest')) {
    out.push({
      key: 'guest',
      text: 'Войдите в аккаунт, чтобы прогресс был на всех устройствах',
      href: '/account',
    });
  }
  return out;
}
