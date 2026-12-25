'use client';

import { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { applyReminder, getReminder, nextFire, reminderAvailable, type Reminder } from '@/lib/reminder';
import { useStore, type State } from '@/lib/store';

/** Текст уведомления: сколько слов будет ждать повторения к моменту показа. */
function useReminderText() {
  const { t } = useI18n();
  return (s: State, r: Reminder) => {
    const at = nextFire(r);
    let due = 0;
    for (const set of s.sets) for (const c of set.cards) if (s.progress[c.id] && s.progress[c.id].due <= at) due++;
    return { title: 'End Words', body: due > 0 ? t('account.reminder.bodyDue', { n: due }) : t('account.reminder.body') };
  };
}

/** Обновляет уведомление при каждом запуске приложения, чтобы число слов было свежим. */
export function ReminderSync() {
  const s = useStore();
  const text = useReminderText();
  const { ready } = useI18n();
  useEffect(() => {
    if (!s.loaded || !ready || !reminderAvailable()) return;
    const r = getReminder();
    if (r.on) applyReminder(r, text(s, r));
    // Достаточно одного раза после загрузки данных и словаря.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.loaded, ready]);
  return null;
}

/** Настройка на странице аккаунта. В браузере не показывается: там уведомлений нет. */
export default function ReminderSetting() {
  const s = useStore();
  const { t } = useI18n();
  const text = useReminderText();
  const [available, setAvailable] = useState(false);
  const [r, setR] = useState<Reminder>({ on: false, hour: 19, minute: 0 });
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    setAvailable(reminderAvailable());
    setR(getReminder());
  }, []);

  if (!available) return null;

  const change = async (next: Reminder) => {
    setR(next);
    const res = await applyReminder(next, text(s, next));
    setDenied(res === 'denied');
    // Не получилось поставить — переключатель не должен показывать «включено».
    if (res !== 'ok') setR({ ...next, on: false });
  };

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="panel stack" style={{ gap: 12 }}>
      <label className="row between">
        <span style={{ fontWeight: 700 }}>{t('account.reminder.title')}</span>
        <input
          type="checkbox"
          checked={r.on}
          onChange={(e) => change({ ...r, on: e.target.checked })}
          style={{ width: 22, height: 22 }}
        />
      </label>
      <p className="muted small">{t('account.reminder.hint')}</p>
      <label className="row between">
        <span>{t('account.reminder.time')}</span>
        <input
          type="time"
          className="input"
          style={{ width: 'auto' }}
          value={`${pad(r.hour)}:${pad(r.minute)}`}
          onChange={(e) => {
            const [h, m] = e.target.value.split(':').map(Number);
            if (Number.isFinite(h) && Number.isFinite(m)) change({ ...r, hour: h, minute: m });
          }}
        />
      </label>
      {denied && <p className="feedback bad">{t('account.reminder.denied')}</p>}
    </div>
  );
}
