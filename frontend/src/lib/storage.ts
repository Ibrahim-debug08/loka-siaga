export const STORAGE_KEYS = {
  home: "loka.home.v1",
  hazardSnapshot: "loka.hazards.snapshot.v1",
  poskoSnapshot: "loka.poskos.snapshot.v1",
  checklist: (kind: string) => `loka.checklist.v1.${kind}`,
  watchlist: "loka.watchlist.v1",
  bag: "loka.bag.v1",
  contacts: "loka.contacts.v1",
  theme: "loka.theme.v1",
  simulator: "loka.simulator.v1",
} as const;

export function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent("loka:storage", { detail: { key } }));
  } catch {
    // Kuota penuh / mode privat: abaikan, fitur tetap berjalan tanpa persistensi.
  }
}

export function removeKey(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
    window.dispatchEvent(new CustomEvent("loka:storage", { detail: { key } }));
  } catch {
    // abaikan
  }
}
