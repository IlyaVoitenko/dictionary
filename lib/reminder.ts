/**
 * Ежедневное напоминание в мобильном приложении. Сайт внутри приложения видит
 * модуль уведомлений через мост Capacitor; в обычном браузере его нет.
 */

interface Permission {
  display: string;
}

interface LocalNotifications {
  checkPermissions(): Promise<Permission>;
  requestPermissions(): Promise<Permission>;
  schedule(o: { notifications: unknown[] }): Promise<unknown>;
  cancel(o: { notifications: { id: number }[] }): Promise<unknown>;
}

export interface Reminder {
  on: boolean;
  hour: number;
  minute: number;
}

const KEY = 'endwords:reminder';
const ID = 1;
const DEFAULT: Reminder = { on: false, hour: 19, minute: 0 };

function plugin(): LocalNotifications | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean; Plugins?: Record<string, unknown> } })
    .Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  return (cap.Plugins?.LocalNotifications as LocalNotifications | undefined) ?? null;
}

/** Есть ли уведомления: только внутри приложения с подключённым модулем. */
export const reminderAvailable = () => plugin() !== null;

export function getReminder(): Reminder {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (r && typeof r.hour === 'number' && typeof r.minute === 'number') {
      return { on: r.on === true, hour: r.hour % 24, minute: r.minute % 60 };
    }
  } catch {
    /* хранилище недоступно */
  }
  return DEFAULT;
}

/** Ближайший момент, когда напоминание сработает. */
export function nextFire(r: Reminder, now = Date.now()): number {
  const d = new Date(now);
  d.setHours(r.hour, r.minute, 0, 0);
  if (d.getTime() <= now) d.setDate(d.getDate() + 1);
  return d.getTime();
}

/**
 * Сохраняет настройку и ставит (или снимает) уведомление.
 * Возвращает 'denied', если уведомления запрещены в настройках телефона.
 */
export async function applyReminder(r: Reminder, text: { title: string; body: string }): Promise<'ok' | 'denied' | 'unavailable'> {
  const ln = plugin();
  if (!ln) return 'unavailable';
  try {
    await ln.cancel({ notifications: [{ id: ID }] });
    if (r.on) {
      let perm = await ln.checkPermissions();
      if (perm.display !== 'granted') perm = await ln.requestPermissions();
      if (perm.display !== 'granted') {
        localStorage.setItem(KEY, JSON.stringify({ ...r, on: false }));
        return 'denied';
      }
      await ln.schedule({
        notifications: [
          { id: ID, title: text.title, body: text.body, schedule: { on: { hour: r.hour, minute: r.minute }, allowWhileIdle: true } },
        ],
      });
    }
    localStorage.setItem(KEY, JSON.stringify(r));
    return 'ok';
  } catch {
    return 'unavailable';
  }
}
