'use client';

import { useEffect, useRef } from 'react';

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)';

/** Закрывает меню клавишей Escape, пока оно открыто. */
export function useEscape(active: boolean, close: () => void) {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
}

/**
 * Окно поверх страницы: фокус переходит внутрь и не выходит наружу по Tab,
 * Escape закрывает, после закрытия фокус возвращается туда, откуда окно открыли.
 * `fallback` — куда вернуть фокус, если той кнопки уже нет (пункт закрытого меню).
 */
export function useDialog<T extends HTMLElement>(active: boolean, close: () => void, fallback?: string) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!active) return;
    const from = document.activeElement as HTMLElement | null;
    const box = ref.current;
    const items = () => (box ? [...box.querySelectorAll<HTMLElement>(FOCUSABLE)] : []);
    (items()[0] ?? box)?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
        return;
      }
      if (e.key !== 'Tab' || !box) return;
      const list = items();
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      const at = document.activeElement;
      if (!box.contains(at)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && at === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && at === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      const back = from?.isConnected && from !== document.body ? from : fallback ? document.querySelector<HTMLElement>(fallback) : null;
      back?.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
  return ref;
}
