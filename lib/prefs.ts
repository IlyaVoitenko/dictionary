/** Настройки занятий, которые живут на устройстве и не синхронизируются. */

const KEY = 'endwords:dailyNew';
export const DAILY_OPTIONS = [5, 10, 15, 20, 30, 50] as const;
export const DAILY_DEFAULT = 15;

/** Сколько новых слов начинать в день. */
export function getDailyNew(): number {
  try {
    const n = Number(localStorage.getItem(KEY));
    if (DAILY_OPTIONS.some((o) => o === n)) return n;
  } catch {
    /* хранилище недоступно */
  }
  return DAILY_DEFAULT;
}

export function setDailyNew(n: number) {
  try {
    localStorage.setItem(KEY, String(n));
  } catch {
    /* хранилище недоступно */
  }
}
