import { beforeEach, describe, expect, it } from 'vitest';
import { loadDeck, saveDeck } from '@/lib/deck';
import { DAILY_DEFAULT, getDailyNew, setDailyNew } from '@/lib/prefs';
import { getReminder, nextFire } from '@/lib/reminder';
import type { StudySet } from '@/lib/types';
import { installStorage } from './storage';

const storage = installStorage();
beforeEach(() => storage.clear());

const set = (ids: string[]): StudySet => ({
  id: 's',
  title: 'T',
  description: '',
  termLang: 'en',
  defLang: 'ru',
  cards: ids.map((id) => ({ id, term: id, def: id })),
  folderId: null,
  createdAt: 1,
  updatedAt: 1,
});

describe('deck memory', () => {
  it('starts with the term on top, in the set order, at the first card', () => {
    expect(loadDeck(set(['a', 'b', 'c']))).toEqual({ front: 'term', shuffled: false, order: ['a', 'b', 'c'], idx: 0 });
  });

  it('remembers the side, the shuffled order and the position', () => {
    saveDeck('s', { front: 'def', shuffled: true, order: ['c', 'a', 'b'], idx: 2 });
    expect(loadDeck(set(['a', 'b', 'c']))).toEqual({ front: 'def', shuffled: true, order: ['c', 'a', 'b'], idx: 2 });
  });

  it('keeps a shuffled deck valid when cards were removed or added', () => {
    saveDeck('s', { front: 'term', shuffled: true, order: ['c', 'gone', 'a'], idx: 2 });
    const d = loadDeck(set(['a', 'c', 'new']));
    expect(d.order).toEqual(['c', 'a', 'new']);
    expect(d.idx).toBe(2);
  });

  it('follows the card, not its number, when the set order changed', () => {
    saveDeck('s', { front: 'term', shuffled: false, order: ['a', 'b', 'c'], idx: 1 });
    expect(loadDeck(set(['x', 'y', 'a', 'b', 'c'])).idx).toBe(3);
  });

  it('never points past the last card', () => {
    saveDeck('s', { front: 'term', shuffled: false, order: ['a', 'b', 'c'], idx: 2 });
    expect(loadDeck(set(['q'])).idx).toBe(0);
    expect(loadDeck(set([])).idx).toBe(0);
  });

  it('updates one field without losing the others', () => {
    saveDeck('s', { front: 'term', shuffled: true, order: ['b', 'a'], idx: 1 });
    saveDeck('s', { front: 'def' });
    expect(loadDeck(set(['a', 'b']))).toEqual({ front: 'def', shuffled: true, order: ['b', 'a'], idx: 1 });
  });

  it('falls back to a fresh deck on broken data', () => {
    storage.setItem('endwords:deck:s', '{not json');
    expect(loadDeck(set(['a'])).idx).toBe(0);
    storage.setItem('endwords:deck:s', '"text"');
    expect(loadDeck(set(['a'])).front).toBe('term');
  });
});

describe('daily portion size', () => {
  it('defaults to 15 and accepts only the offered sizes', () => {
    expect(getDailyNew()).toBe(DAILY_DEFAULT);
    setDailyNew(30);
    expect(getDailyNew()).toBe(30);
    setDailyNew(7);
    expect(getDailyNew()).toBe(DAILY_DEFAULT);
  });
});

describe('daily reminder', () => {
  it('is off at 19:00 until the user turns it on', () => {
    expect(getReminder()).toEqual({ on: false, hour: 19, minute: 0 });
  });

  it('fires later today when the time is still ahead, otherwise tomorrow', () => {
    const noon = new Date(2026, 4, 10, 12, 0, 0).getTime();
    const at = { on: true, hour: 19, minute: 30 };
    expect(new Date(nextFire(at, noon))).toEqual(new Date(2026, 4, 10, 19, 30, 0));
    const late = new Date(2026, 4, 10, 19, 30, 0).getTime();
    expect(new Date(nextFire(at, late))).toEqual(new Date(2026, 4, 11, 19, 30, 0));
  });
});
