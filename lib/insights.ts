import { currentStreak, dayKey, type Account, type State } from './store';
import { statusOf } from './study';
import type { I18n } from './i18n';
import type { StudySet } from './types';

const DAY = 86_400_000;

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

const ACHIEVEMENT_IDS = [
  'streak-3',
  'streak-7',
  'streak-30',
  'words-10',
  'words-50',
  'words-100',
  'words-500',
  'answers-100',
  'answers-1000',
  'sets-1',
  'sets-5',
  'match-30',
  'blitz-20',
  'rain-15',
] as const;

export type AchievementId = (typeof ACHIEVEMENT_IDS)[number];

/** Название и описание лежат в словаре: `achievements.<id>.title` и `achievements.<id>.desc`. */
export interface Achievement {
  id: AchievementId;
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

  const make = (id: AchievementId, value: number, goal: number): Achievement => ({
    id,
    value: Math.min(value, goal),
    goal,
    done: value >= goal,
  });

  return [
    make('streak-3', streak, 3),
    make('streak-7', streak, 7),
    make('streak-30', streak, 30),
    make('words-10', mastered, 10),
    make('words-50', mastered, 50),
    make('words-100', mastered, 100),
    make('words-500', mastered, 500),
    make('answers-100', answers, 100),
    make('answers-1000', answers, 1000),
    make('sets-1', ownSets, 1),
    make('sets-5', ownSets, 5),
    make('match-30', fastMatch < 30_000 ? 1 : 0, 1),
    make('blitz-20', top('blitz'), 20),
    make('rain-15', top('rain'), 15),
  ];
}

// ---------- уведомления ----------

export interface Note {
  key: string;
  text: string;
  href: string;
}

/** Актуальные уведомления. Просмотренные достижения в список не попадают. Тексты берутся из словаря. */
export function notes(s: State, acc: Account, { t, tn }: Pick<I18n, 't' | 'tn'>): Note[] {
  if (!s.loaded) return [];
  const now = Date.now();
  const today = dayKey(now);
  const out: Note[] = [];

  const due = dueCount(s);
  if (due > 0) {
    out.push({ key: `due:${today}`, text: tn('notes.due', due), href: '/review' });
  }
  if (s.streak.count > 0 && s.streak.last === dayKey(now - DAY)) {
    out.push({
      key: `streak:${today}`,
      text: tn('notes.streak', s.streak.count),
      href: due > 0 ? '/review' : '/library',
    });
  }
  for (const a of achievements(s)) {
    if (a.done && !s.seen.includes(`ach:${a.id}`)) {
      out.push({ key: `ach:${a.id}`, text: t('notes.achievement', { title: t(`achievements.${a.id}.title`) }), href: '/achievements' });
    }
  }
  if (acc.status === 'error') {
    out.push({
      key: `sync:${today}`,
      text: t('notes.offline'),
      href: '/account',
    });
  }
  if (acc.checked && !acc.user && !s.seen.includes('guest')) {
    out.push({
      key: 'guest',
      text: t('notes.guest'),
      href: '/account',
    });
  }
  return out;
}
