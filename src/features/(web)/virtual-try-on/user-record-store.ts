"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useAuth } from "@/src/auth";

/**
 * Shared per-user `localStorage`-backed map keyed by positive product id.
 * Keeps an in-memory snapshot per storage key so `useSyncExternalStore` always
 * observes referential stability until a write or cross-tab `storage` event.
 */
export function createUserRecordStore<TValue>(
  keyPrefix: string,
  isValidValue: (value: unknown) => value is TValue,
) {
  const empty = {} as Record<number, TValue>;
  const listeners = new Set<() => void>();
  const memory = new Map<string, Record<number, TValue>>();

  function read(key: string): Record<number, TValue> {
    const known = memory.get(key);
    if (known) return known;
    let value = empty;
    try {
      const stored = JSON.parse(localStorage.getItem(key) ?? "null");
      if (stored && typeof stored === "object" && !Array.isArray(stored)) {
        const sanitized: Record<number, TValue> = {};
        for (const [idKey, entry] of Object.entries(stored)) {
          const id = Number(idKey);
          if (Number.isInteger(id) && id > 0 && isValidValue(entry)) {
            sanitized[id] = entry;
          }
        }
        value = sanitized;
      }
    } catch {
      // Storage is optional: the choice then lasts until the page is reloaded.
    }
    memory.set(key, value);
    return value;
  }

  function write(key: string, value: Record<number, TValue>) {
    memory.set(key, value);
    try {
      if (Object.keys(value).length === 0) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(value));
      }
    } catch {
      // See read().
    }
    listeners.forEach((listener) => listener());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    const fromOtherTab = (event: StorageEvent) => {
      if (!event.key || event.key.startsWith(keyPrefix)) {
        memory.clear();
        listener();
      }
    };
    window.addEventListener("storage", fromOtherTab);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", fromOtherTab);
    };
  }

  function setEntry(userId: number | string | undefined, productId: number, value: TValue | null) {
    if (!userId) return;
    const key = `${keyPrefix}:${userId}`;
    const current = read(key);
    if ((current[productId] ?? null) === value) return;
    const next = { ...current };
    if (value !== null) next[productId] = value; else delete next[productId];
    write(key, next);
  }

  function pruneEntries(userId: number | string | undefined, validIds: Set<number>) {
    if (!userId) return;
    const key = `${keyPrefix}:${userId}`;
    const current = read(key);
    const keys = Object.keys(current);
    if (keys.length === 0) return;
    let changed = false;
    const next: Record<number, TValue> = {};
    for (const idKey of keys) {
      const id = Number(idKey);
      if (validIds.has(id)) {
        next[id] = current[id];
      } else {
        changed = true;
      }
    }
    if (changed) write(key, next);
  }

  function useStore() {
    const { user } = useAuth();
    const key = user ? `${keyPrefix}:${user.id}` : null;
    const entries = useSyncExternalStore(subscribe, () => (key ? read(key) : empty), () => empty);

    const set = useCallback(
      (productId: number, value: TValue | null) => setEntry(user?.id, productId, value),
      [user?.id],
    );

    const prune = useCallback(
      (validIds: Set<number>) => pruneEntries(user?.id, validIds),
      [user?.id],
    );

    return { entries, set, prune };
  }

  return { useStore, setEntry };
}
