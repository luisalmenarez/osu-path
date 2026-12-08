'use client';

import { useSyncExternalStore } from 'react';

import { applyChange, type PracticeChange } from './rules';
import { type PracticeMap, practiceMapSchema } from './schema';

/*
 * The practice list kept in this browser when there is no database (docs/decisions.md, osu!path
 * 033), per osu! ID: the same shape and changes as in Postgres (rules.ts, applyChange).
 */

const PREFIX = 'osu-path:practice:';
const EMPTY: readonly PracticeMap[] = [];
const lists = new Map<number, readonly PracticeMap[]>();
const listeners = new Set<() => void>();

function load(userId: number): readonly PracticeMap[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(PREFIX + userId) ?? '[]');
    const parsed = practiceMapSchema.array().safeParse(stored);
    return parsed.success ? parsed.data : EMPTY;
  } catch {
    return EMPTY; // no storage (private mode, blocked) or a broken value
  }
}

/** The list; the same array until it changes, as useSyncExternalStore needs. */
function localList(userId: number): readonly PracticeMap[] {
  if (!lists.has(userId)) lists.set(userId, load(userId));
  return lists.get(userId)!;
}

/** Applies a change to the browser's list and tells every reader. */
export function changeLocal(userId: number, change: PracticeChange): void {
  const next = applyChange(localList(userId), change);
  lists.set(userId, next);
  try {
    localStorage.setItem(PREFIX + userId, JSON.stringify(next));
  } catch {
    // Full or blocked: the list lasts this visit only.
  }
  for (const listener of listeners) listener();
}

/** Listens to this page's changes and to other tabs' (the storage event). */
function subscribe(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (!event.key?.startsWith(PREFIX)) return;
    lists.delete(Number(event.key.slice(PREFIX.length)));
    listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

/** The browser's list of a player; empty on the server, while hydrating and without a player. */
export const useLocalPractice = (userId: number | null) =>
  useSyncExternalStore(
    subscribe,
    () => (userId === null ? EMPTY : localList(userId)),
    () => EMPTY,
  );
