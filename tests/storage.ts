/** A minimal in-memory `localStorage` for code that keeps device-local state. */
export function installStorage() {
  const data = new Map<string, string>();
  const storage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, String(v)),
    removeItem: (k: string) => void data.delete(k),
    clear: () => data.clear(),
  };
  const g = globalThis as Record<string, unknown>;
  g.localStorage = storage;
  g.window = g;
  return storage;
}
