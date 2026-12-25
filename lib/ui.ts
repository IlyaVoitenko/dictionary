'use client';

import { useSyncExternalStore } from 'react';

/** Состояние интерфейса, общее для шапки, бокового меню и библиотеки. */
interface Ui {
  query: string;
  folder: string | null;
}

let ui: Ui = { query: '', folder: null };
const INITIAL = ui;
const listeners = new Set<() => void>();

export function setUi(patch: Partial<Ui>) {
  ui = { ...ui, ...patch };
  listeners.forEach((l) => l());
}

export function useUi(): Ui {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => ui,
    () => INITIAL,
  );
}
