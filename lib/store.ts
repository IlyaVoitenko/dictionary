'use client';

import { useSyncExternalStore } from 'react';
import { mergeDocs, sanitizeDoc, type Doc } from './merge';
import { catalogFor, defaultDefLang } from './catalog';
import { STARTER_SLUGS, type CatalogSet } from './seed';
import type { StudySet } from './types';

const KEY = 'endwords:v1';
const DAY = 86_400_000;
/** Интервалы повторения по «коробкам», в днях. */
const INTERVALS = [0, 1, 2, 4, 8, 16];

export interface State extends Doc {
  loaded: boolean;
  /** id аккаунта, которому принадлежат локальные данные (null — гость). */
  owner: string | null;
  /** Ключи уже просмотренных уведомлений (только на этом устройстве). */
  seen: string[];
}

const EMPTY: State = {
  loaded: false,
  sets: [],
  folders: [],
  progress: {},
  streak: { last: '', count: 0, at: 0, best: 0 },
  best: {},
  scores: {},
  deleted: {},
  owner: null,
  seen: [],
};

let state: State = EMPTY;
let inited = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export const uid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

/** Стартовые наборы — на языке интерфейса, который выбран к первому запуску. */
function starterCatalog(): CatalogSet[] {
  let ui = 'en';
  try {
    ui = localStorage.getItem('endwords:lang') ?? 'en';
  } catch {
    /* хранилище недоступно */
  }
  return catalogFor(ui, defaultDefLang(ui));
}

/**
 * Стартовые наборы получают постоянные id и нулевое время правки: на разных
 * устройствах они совпадают, а любое изменение или удаление оказывается новее.
 */
export function fromCatalog(c: CatalogSet, starter = false): StudySet {
  const now = starter ? 0 : Date.now();
  return {
    id: starter ? `starter-${c.slug}` : uid(),
    title: c.title,
    description: c.description,
    termLang: c.termLang,
    defLang: c.defLang,
    cards: c.pairs.map(([term, def], i) => ({
      id: starter ? `starter-${c.slug}-${i}` : uid(),
      term,
      def,
    })),
    folderId: null,
    source: c.slug,
    createdAt: now,
    updatedAt: now,
  };
}

const fresh = (): State => ({
  ...EMPTY,
  loaded: true,
  sets: starterCatalog()
    .filter((c) => STARTER_SLUGS.includes(c.slug))
    .map((c) => fromCatalog(c, true)),
});

const docOf = (s: State): Doc => ({
  sets: s.sets,
  folders: s.folders,
  progress: s.progress,
  streak: s.streak,
  best: s.best,
  scores: s.scores,
  deleted: s.deleted,
});

function read(): State | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    const doc = sanitizeDoc(data);
    if (!doc) return null;
    return {
      ...EMPTY,
      ...doc,
      owner: typeof data.owner === 'string' ? data.owner : null,
      seen: Array.isArray(data.seen) ? data.seen.filter((k: unknown) => typeof k === 'string') : [],
      loaded: true,
    };
  } catch {
    return null;
  }
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...state, loaded: undefined }));
  } catch {
    /* хранилище недоступно или переполнено */
  }
}

function init() {
  if (inited || typeof window === 'undefined') return;
  inited = true;
  const saved = read();
  if (saved) {
    state = saved;
  } else {
    state = fresh();
    persist();
  }
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    const next = read();
    if (next) {
      state = next;
      notify();
    }
  });
  const wake = () => {
    if (account.user) void sync();
    else if (state.owner) void checkSession();
  };
  window.addEventListener('focus', wake);
  window.addEventListener('online', wake);
  void checkSession();
}

function update(fn: (s: State) => State) {
  init();
  state = fn(state);
  persist();
  notify();
  scheduleSync();
}

export function useStore(): State {
  return useSyncExternalStore(
    (cb) => {
      init();
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => {
      init();
      return state;
    },
    () => EMPTY,
  );
}

// ---------- аккаунт и синхронизация ----------

export interface Account {
  user: { id: string; email: string } | null;
  /** Уже известно, есть ли активная сессия. */
  checked: boolean;
  status: 'idle' | 'syncing' | 'error';
  lastSync: number | null;
  /** Открыта ли регистрация новых аккаунтов на сервере. */
  signup: boolean;
}

const NO_ACCOUNT: Account = {
  user: null,
  checked: false,
  status: 'idle',
  lastSync: null,
  signup: true,
};
let account: Account = NO_ACCOUNT;
const accountListeners = new Set<() => void>();

function setAccount(patch: Partial<Account>) {
  account = { ...account, ...patch };
  accountListeners.forEach((l) => l());
}

export function useAccount(): Account {
  return useSyncExternalStore(
    (cb) => {
      init();
      accountListeners.add(cb);
      return () => accountListeners.delete(cb);
    },
    () => account,
    () => NO_ACCOUNT,
  );
}

let timer: ReturnType<typeof setTimeout> | undefined;
let inFlight = false;
let dirty = false;

function scheduleSync() {
  if (!account.user) return;
  clearTimeout(timer);
  timer = setTimeout(() => void sync(), 1200);
}

async function sync(): Promise<void> {
  if (!account.user) return;
  if (inFlight) {
    dirty = true;
    return;
  }
  inFlight = true;
  dirty = false;
  clearTimeout(timer);
  setAccount({ status: 'syncing' });
  const sent = state;
  try {
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(docOf(sent)),
    });
    if (res.status === 401) {
      setAccount({ user: null, status: 'idle' });
      return;
    }
    if (!res.ok) throw new Error('sync failed');
    const doc = sanitizeDoc((await res.json()).doc);
    if (!doc) throw new Error('bad response');
    // Пока шёл запрос, пользователь мог что-то изменить — эти правки нельзя потерять.
    const changed = state !== sent;
    state = { ...state, ...(changed ? mergeDocs(doc, docOf(state)) : doc) };
    persist();
    notify();
    if (changed) dirty = true;
    setAccount({ status: 'idle', lastSync: Date.now() });
  } catch {
    setAccount({ status: 'error' });
  } finally {
    inFlight = false;
    if (dirty && account.user && account.status !== 'error') scheduleSync();
  }
}

/** Привязывает локальные данные к аккаунту; чужие данные с этого устройства не подмешиваются. */
function adopt(user: { id: string }) {
  if (state.owner && state.owner !== user.id) state = fresh();
  state = { ...state, owner: user.id };
  persist();
  notify();
}

async function checkSession() {
  try {
    const res = await fetch('/api/auth/me', { cache: 'no-store' });
    const { user, signup } = await res.json();
    if (user) {
      adopt(user);
      setAccount({ user, checked: true });
      await sync();
    } else {
      setAccount({ user: null, checked: true, signup: signup !== false });
    }
  } catch {
    setAccount({ checked: true });
  }
}

async function post(url: string, body: unknown) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

/** Ошибки возвращаются кодами; текст по коду даёт tErr из lib/i18n. */
const OFFLINE = 'offline';

/** Содержание набора, которое открывается по ссылке. */
export interface SharedSet {
  title: string;
  description: string;
  termLang: string;
  defLang: string;
  cards: { term: string; def: string; image?: string; example?: string }[];
}

type ShareResult = { id: string | null; error?: string };

async function shareCall(url: string, init?: RequestInit): Promise<ShareResult> {
  try {
    const res = await fetch(url, init);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { id: null, error: data.error ?? 'generic' };
    return { id: typeof data.id === 'string' ? data.id : null };
  } catch {
    return { id: null, error: OFFLINE };
  }
}

/** Ссылки на наборы. */
export const share = {
  get: (setId: string) => shareCall(`/api/share?set=${encodeURIComponent(setId)}`),
  publish: (set: StudySet) =>
    shareCall('/api/share', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ set }),
    }),
  revoke: (setId: string) => shareCall(`/api/share?set=${encodeURIComponent(setId)}`, { method: 'DELETE' }),
  async open(id: string): Promise<{ set?: SharedSet; error?: string }> {
    try {
      const res = await fetch(`/api/share/${encodeURIComponent(id)}`);
      const data = await res.json().catch(() => ({}));
      return res.ok && data.set ? { set: data.set } : { error: data.error ?? 'generic' };
    } catch {
      return { error: OFFLINE };
    }
  },
};

export const auth = {
  /** Вход или регистрация. Возвращает текст ошибки или null при успехе. */
  async submit(mode: 'login' | 'register', email: string, password: string): Promise<string | null> {
    try {
      const { ok, data } = await post(`/api/auth/${mode}`, { email, password });
      if (!ok) return data.error ?? 'generic';
      adopt(data.user);
      setAccount({ user: data.user, checked: true });
      await sync();
      return null;
    } catch {
      return OFFLINE;
    }
  },
  /**
   * Выход. Перед ним отправляются последние изменения; если это не удалось,
   * возвращает false — вызывающий решает, выходить ли с потерей несохранённого.
   */
  async logout(force = false): Promise<boolean> {
    clearTimeout(timer);
    await sync();
    if (account.status === 'error' && !force) return false;
    try {
      await post('/api/auth/logout', {});
    } catch {
      /* сессия истечёт сама */
    }
    state = fresh();
    persist();
    notify();
    setAccount({ user: null, status: 'idle', lastSync: null });
    return true;
  },
  /** Удаляет аккаунт на сервере; данные остаются на этом устройстве. */
  async remove(password: string): Promise<string | null> {
    try {
      const { ok, data } = await post('/api/auth/delete', { password });
      if (!ok) return data.error ?? 'generic';
      clearTimeout(timer);
      state = { ...state, owner: null };
      persist();
      notify();
      setAccount({ user: null, status: 'idle', lastSync: null });
      return null;
    } catch {
      return OFFLINE;
    }
  },
  /** Смена пароля. Возвращает текст ошибки или null при успехе. */
  async changePassword(current: string, next: string): Promise<string | null> {
    try {
      const { ok, data } = await post('/api/auth/password', { current, next });
      return ok ? null : (data.error ?? 'generic');
    } catch {
      return OFFLINE;
    }
  },
  syncNow: () => sync(),
};

// ---------- действия ----------

export const dayKey = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

const touchSet = (s: State, id: string, fn: (x: StudySet) => StudySet): State => ({
  ...s,
  sets: s.sets.map((x) => (x.id === id ? { ...fn(x), updatedAt: Date.now() } : x)),
});

export const actions = {
  saveSet(set: StudySet) {
    update((s) => {
      const next = { ...set, updatedAt: Date.now() };
      const exists = s.sets.some((x) => x.id === set.id);
      return {
        ...s,
        sets: exists ? s.sets.map((x) => (x.id === set.id ? next : x)) : [next, ...s.sets],
      };
    });
  },
  deleteSet(id: string) {
    update((s) => {
      const set = s.sets.find((x) => x.id === id);
      const progress = { ...s.progress };
      set?.cards.forEach((c) => delete progress[c.id]);
      const best = { ...s.best };
      delete best[id];
      const scores = Object.fromEntries(
        Object.entries(s.scores).filter(([k]) => !k.endsWith(`:${id}`)),
      );
      return {
        ...s,
        sets: s.sets.filter((x) => x.id !== id),
        progress,
        best,
        scores,
        deleted: { ...s.deleted, [id]: Date.now() },
      };
    });
  },
  duplicateSet(id: string, copyTitle: (title: string) => string): string | null {
    const src = state.sets.find((x) => x.id === id);
    if (!src) return null;
    const now = Date.now();
    const copy: StudySet = {
      ...src,
      id: uid(),
      title: copyTitle(src.title),
      source: undefined,
      cards: src.cards.map((c) => ({ ...c, id: uid() })),
      createdAt: now,
      updatedAt: now,
    };
    update((s) => ({ ...s, sets: [copy, ...s.sets] }));
    return copy.id;
  },
  /** Добавляет набор, открытый по ссылке, как собственную копию. */
  addSharedSet(shared: SharedSet): string {
    const now = Date.now();
    const set: StudySet = {
      id: uid(),
      title: shared.title,
      description: shared.description,
      termLang: shared.termLang,
      defLang: shared.defLang,
      cards: shared.cards.map((c) => ({ id: uid(), term: c.term, def: c.def, ...(c.image ? { image: c.image } : {}), ...(c.example ? { example: c.example } : {}) })),
      folderId: null,
      createdAt: now,
      updatedAt: now,
    };
    update((s) => ({ ...s, sets: [set, ...s.sets] }));
    return set.id;
  },
  addCatalogSet(c: CatalogSet): string {
    const set = fromCatalog(c);
    update((s) => ({ ...s, sets: [set, ...s.sets] }));
    return set.id;
  },
  toggleStar(setId: string, cardId: string) {
    update((s) =>
      touchSet(s, setId, (x) => ({
        ...x,
        cards: x.cards.map((c) => (c.id === cardId ? { ...c, starred: !c.starred } : c)),
      })),
    );
  },
  moveSet(setId: string, folderId: string | null) {
    update((s) => touchSet(s, setId, (x) => ({ ...x, folderId })));
  },
  addFolder(name: string): string {
    const f = { id: uid(), name, updatedAt: Date.now() };
    update((s) => ({ ...s, folders: [...s.folders, f] }));
    return f.id;
  },
  renameFolder(id: string, name: string) {
    update((s) => ({
      ...s,
      folders: s.folders.map((f) => (f.id === id ? { ...f, name, updatedAt: Date.now() } : f)),
    }));
  },
  deleteFolder(id: string) {
    update((s) => {
      const now = Date.now();
      return {
        ...s,
        folders: s.folders.filter((f) => f.id !== id),
        sets: s.sets.map((x) => (x.folderId === id ? { ...x, folderId: null, updatedAt: now } : x)),
        deleted: { ...s.deleted, [id]: now },
      };
    });
  },
  recordAnswer(cardId: string, ok: boolean) {
    update((s) => {
      const now = Date.now();
      const p = s.progress[cardId] ?? { box: 0, due: 0, correct: 0, wrong: 0, last: 0 };
      const box = ok ? Math.min(5, p.box + 1) : Math.max(0, p.box - 2);
      const today = dayKey(now);
      let streak = s.streak;
      if (streak.last !== today) {
        const count = streak.last === dayKey(now - DAY) ? streak.count + 1 : 1;
        streak = { last: today, count, at: now, best: Math.max(streak.best, count) };
      }
      return {
        ...s,
        streak,
        progress: {
          ...s.progress,
          [cardId]: {
            box,
            due: now + INTERVALS[box] * DAY,
            correct: p.correct + (ok ? 1 : 0),
            wrong: p.wrong + (ok ? 0 : 1),
            last: now,
            // У слов, начатых до появления дневной порции, даты первой встречи нет.
            ...(s.progress[cardId] ? (p.first ? { first: p.first } : {}) : { first: now }),
          },
        },
      };
    });
  },
  resetProgress(setId: string) {
    update((s) => {
      const set = s.sets.find((x) => x.id === setId);
      const now = Date.now();
      const progress = { ...s.progress };
      const deleted = { ...s.deleted };
      set?.cards.forEach((c) => {
        if (progress[c.id]) deleted[c.id] = now;
        delete progress[c.id];
      });
      return { ...s, progress, deleted };
    });
  },
  setBest(setId: string, ms: number) {
    update((s) =>
      s.best[setId] && s.best[setId] <= ms ? s : { ...s, best: { ...s.best, [setId]: ms } },
    );
  },
  /** Рекорд игры на очки: сохраняется только лучший результат. */
  setScore(game: string, setId: string, score: number) {
    const key = `${game}:${setId}`;
    update((s) => ((s.scores[key] ?? 0) >= score ? s : { ...s, scores: { ...s.scores, [key]: score } }));
  },
  /** Помечает уведомления просмотренными (хранится только на этом устройстве). */
  markSeen(keys: string[]) {
    init();
    const fresh = keys.filter((k) => !state.seen.includes(k));
    if (!fresh.length) return;
    state = { ...state, seen: [...state.seen, ...fresh].slice(-200) };
    persist();
    notify();
  },
  exportAll(): string {
    return JSON.stringify(docOf(state), null, 2);
  },
  /** Добавляет данные из резервной копии к текущим; наборы из файла восстанавливаются, даже если были удалены. */
  importAll(json: string): boolean {
    try {
      const doc = sanitizeDoc(JSON.parse(json));
      if (!doc) return false;
      const now = Date.now();
      doc.sets = doc.sets.map((x) => (x.id in state.deleted ? { ...x, updatedAt: now } : x));
      doc.deleted = {};
      update((s) => ({ ...s, ...mergeDocs(docOf(s), doc) }));
      return true;
    } catch {
      return false;
    }
  },
};

/** Текущая серия дней: обнуляется, если вчера и сегодня занятий не было. */
export function currentStreak(s: State): number {
  const now = Date.now();
  if (s.streak.last === dayKey(now) || s.streak.last === dayKey(now - DAY)) return s.streak.count;
  return 0;
}
