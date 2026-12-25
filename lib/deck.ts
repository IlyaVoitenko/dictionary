/**
 * Состояние колоды карточек набора: какая сторона сверху, перемешана ли,
 * в каком порядке идут карточки и на какой остановились. Живёт на устройстве.
 */
import type { Side, StudySet } from './types';

export interface Deck {
  front: Side;
  shuffled: boolean;
  order: string[];
  idx: number;
}

const key = (setId: string) => `endwords:deck:${setId}`;

export function loadDeck(set: StudySet): Deck {
  const ids = set.cards.map((c) => c.id);
  const fresh: Deck = { front: 'term', shuffled: false, order: ids, idx: 0 };
  if (typeof window === 'undefined') return fresh;
  try {
    const d = JSON.parse(localStorage.getItem(key(set.id)) ?? 'null');
    if (!d || typeof d !== 'object') return fresh;
    const front: Side = d.front === 'def' ? 'def' : 'term';
    const shuffled = d.shuffled === true && Array.isArray(d.order);
    let order = ids;
    let idx = Number.isInteger(d.idx) && d.idx > 0 ? (d.idx as number) : 0;
    if (shuffled) {
      // Набор мог измениться: удалённые карточки убираем, новые ставим в конец.
      const live = new Set(ids);
      const saved: string[] = (d.order as unknown[]).filter((x): x is string => typeof x === 'string' && live.has(x));
      const seen = new Set(saved);
      order = [...saved, ...ids.filter((x) => !seen.has(x))];
    } else if (typeof d.at === 'string' && ids.includes(d.at)) {
      // В исходном порядке место помним по самой карточке, а не по номеру.
      idx = ids.indexOf(d.at);
    }
    return { front, shuffled, order, idx: Math.min(idx, Math.max(0, order.length - 1)) };
  } catch {
    return fresh;
  }
}

export function saveDeck(setId: string, d: Partial<Deck>) {
  try {
    const old = JSON.parse(localStorage.getItem(key(setId)) ?? '{}') ?? {};
    const next = { ...old, ...d };
    if (!next.shuffled) delete next.order;
    if (d.order && d.idx !== undefined) next.at = d.order[d.idx];
    localStorage.setItem(key(setId), JSON.stringify(next));
  } catch {
    /* хранилище недоступно */
  }
}
