'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import Icon from '@/components/Icon';
import { notes } from '@/lib/insights';
import { actions, useAccount, useStore } from '@/lib/store';

export default function Bell() {
  const s = useStore();
  const acc = useAccount();
  const [open, setOpen] = useState(false);

  const list = notes(s, acc);
  const unread = list.filter((n) => !s.seen.includes(n.key)).length;

  const close = () => {
    setOpen(false);
    actions.markSeen(list.map((n) => n.key));
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <div className="bell">
      <button
        className="icon-btn"
        aria-label={unread ? `Уведомления, новых: ${unread}` : 'Уведомления'}
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <Icon name="bell" />
        {unread > 0 && <span className="count">{unread}</span>}
      </button>
      {open && (
        <>
          <div className="bell-back" onClick={close} />
          <div className="bell-menu" role="dialog" aria-label="Уведомления">
            <b>Уведомления</b>
            {list.length === 0 && <p className="muted small">Пока ничего нового. Здесь появятся напоминания о повторении и достижения.</p>}
            {list.map((n) => (
              <Link key={n.key} href={n.href} className="note" onClick={close}>
                {!s.seen.includes(n.key) && <span className="dot mastered" />}
                {n.text}
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
