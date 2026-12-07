/*
 * Downloading maps from the player's own browser, straight from community mirrors: nothing goes
 * through our server (docs/decisions.md, osu!path 020). Only the mirrors that answer with CORS
 * can be read by fetch; their origins, redirects included, are in the CSP's connect-src
 * (src/lib/content-security-policy.ts).
 */

/** The mirrors fetch tries, in order: the first is also the direct link when all fail. */
export const MIRRORS = [
  (setId: number) => `https://osu.direct/api/d/${setId}`,
  (setId: number) => `https://api.nerinyan.moe/d/${setId}`,
] as const;

const MIRROR_TIMEOUT_MS = 120_000;

export const directLink = (setId: number) => MIRRORS[0](setId);

/** An .osz is a zip and starts with "PK"; anything else is the mirror's error page. */
export async function isZip(blob: Blob): Promise<boolean> {
  const [p, k] = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  return p === 0x50 && k === 0x4b;
}

/** The set's .osz from the first mirror that gives a zip, or null if none does. */
export async function fetchOsz(
  setId: number,
  signal?: AbortSignal,
  fetcher: typeof fetch = fetch,
): Promise<Blob | null> {
  for (const mirror of MIRRORS) {
    // A mirror that hangs gives way to the next; 2 min leave room for a big set on a slow line.
    const timeout = AbortSignal.timeout(MIRROR_TIMEOUT_MS);
    try {
      const response = await fetcher(mirror(setId), {
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
      if (!response.ok) continue;
      const blob = await response.blob();
      if (await isZip(blob)) return blob;
    } catch (error) {
      if (signal?.aborted) throw error;
      // A network or CORS failure: the next mirror.
    }
  }
  return null;
}

/** The file's name: "499809 Collision Chaos.osz", without what a file system refuses. */
export const fileName = (setId: number, title: string) =>
  `${setId} ${title.replace(/[\\/:*?"<>|]/g, '').trim()}.osz`;

/** Hands the browser a file to save, from memory. */
export function save(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // The browser has read it by then; 1 min leaves room for a slow disk.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Fetches a set, saves it and marks it downloaded; false if no mirror gave a zip. */
export async function downloadSet(
  map: { setId: number; title: string },
  signal?: AbortSignal,
): Promise<boolean> {
  const blob = await fetchOsz(map.setId, signal);
  if (!blob) return false;
  save(blob, fileName(map.setId, map.title));
  markDownloaded(map.setId);
  return true;
}

/** Waits `ms`, or less if the signal aborts. */
export const pause = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => (clearTimeout(timer), resolve()), { once: true });
  });

/** How a queue ended; `failed` holds the sets no mirror gave, in order. */
export type QueueResult = { saved: number; failed: number[]; canceled: boolean };

/**
 * Downloads `setIds` one after another, skipping the ones already downloaded, with a short pause
 * between each so the mirror and the browser keep up. `onProgress(3, 12)`: the third of twelve
 * has started. A failed map doesn't stop the rest; aborting the signal does.
 */
export async function runQueue(
  setIds: number[],
  {
    skip,
    download,
    onProgress,
    signal,
    wait = pause,
    gapMs = 1000,
  }: {
    skip: ReadonlySet<number>;
    download: (setId: number, signal: AbortSignal) => Promise<boolean>;
    onProgress: (current: number, total: number) => void;
    signal: AbortSignal;
    wait?: (ms: number, signal: AbortSignal) => Promise<void>;
    gapMs?: number;
  },
): Promise<QueueResult> {
  const pending = [...new Set(setIds)].filter((id) => !skip.has(id));
  const result: QueueResult = { saved: 0, failed: [], canceled: false };
  for (const [index, setId] of pending.entries()) {
    if (index > 0) await wait(gapMs, signal);
    if (signal.aborted) return { ...result, canceled: true };
    onProgress(index + 1, pending.length);
    try {
      if (await download(setId, signal)) result.saved++;
      else result.failed.push(setId);
    } catch {
      if (signal.aborted) return { ...result, canceled: true };
      result.failed.push(setId);
    }
  }
  return result;
}

/*
 * Where "Download all" puts the maps, so the browser asks once and not once per map: a folder the
 * player picks (Chromium's File System Access API), or else one .zip saved at the end
 * (docs/decisions.md, osu!path 025).
 */
export type SaveMode = 'folder' | 'zip';

type PickFolder = (options: {
  id: string;
  mode: 'readwrite';
  startIn: 'downloads';
}) => Promise<FileSystemDirectoryHandle>;

export const saveMode = (win: object): SaveMode =>
  typeof (win as { showDirectoryPicker?: unknown }).showDirectoryPicker === 'function'
    ? 'folder'
    : 'zip';

/**
 * Asks for the folder; it must run in the click itself (the picker needs a user gesture). Null
 * when there is no picker or the browser refuses it (a policy, a frame): the zip way then.
 */
export async function pickFolder(
  win: object,
): Promise<FileSystemDirectoryHandle | 'canceled' | null> {
  if (saveMode(win) !== 'folder') return null;
  try {
    const pick = (win as { showDirectoryPicker: PickFolder }).showDirectoryPicker;
    return await pick.call(win, { id: 'osu-path-maps', mode: 'readwrite', startIn: 'downloads' });
  } catch (error) {
    return error instanceof DOMException && error.name === 'AbortError' ? 'canceled' : null;
  }
}

/** Writes one .osz into the picked folder, replacing a file of the same name. */
export async function writeToFolder(
  folder: FileSystemDirectoryHandle,
  name: string,
  blob: Blob,
): Promise<void> {
  const file = await folder.getFileHandle(name, { create: true });
  await blob.stream().pipeTo(await file.createWritable());
}

export type FetchedMap = { setId: number; name: string; blob: Blob };

/** Above this a .zip is split: the browser holds the maps and the .zip in memory at once. */
export const ZIP_PART_BYTES = 500e6;

/** The maps in parts of `limit` bytes or less, in order; a bigger map gets a part of its own. */
export function splitBySize<T extends { blob: { size: number } }>(
  maps: T[],
  limit = ZIP_PART_BYTES,
): T[][] {
  const parts: T[][] = [];
  let size = 0;
  for (const map of maps) {
    const last = parts.at(-1);
    if (last && size + map.blob.size <= limit) {
      last.push(map);
      size += map.blob.size;
    } else {
      parts.push([map]);
      size = map.blob.size;
    }
  }
  return parts;
}

/** One .zip with the .osz files stored as they are: they're zips already, nothing to gain. */
export async function buildZip(maps: { name: string; blob: Blob }[]): Promise<Blob> {
  const { Zip, ZipPassThrough } = await import('fflate'); // only when saving, not in the page
  const chunks: Uint8Array[] = [];
  const errors: Error[] = [];
  const zip = new Zip((error, chunk) => (error ? errors.push(error) : chunks.push(chunk)));
  for (const map of maps) {
    const entry = new ZipPassThrough(map.name);
    zip.add(entry);
    entry.push(new Uint8Array(await map.blob.arrayBuffer()), true);
  }
  zip.end();
  if (errors[0]) throw errors[0];
  return new Blob(chunks as BlobPart[], { type: 'application/zip' });
}

/*
 * The sets already downloaded from this browser, in localStorage so the check survives a reload.
 * It doesn't replace the script's .descargados.txt: each knows only its own downloads.
 */
const KEY = 'osu-path:downloaded';
const EMPTY: ReadonlySet<number> = new Set();
let downloaded: ReadonlySet<number> | null = null;
const listeners = new Set<() => void>();

function load(): ReadonlySet<number> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return new Set(Array.isArray(stored) ? stored.filter(Number.isInteger) : []);
  } catch {
    return new Set(); // no storage (private mode, blocked) or a broken value
  }
}

/** The downloaded sets; the same object until one is added, as useSyncExternalStore needs. */
export const downloadedSets = (): ReadonlySet<number> =>
  typeof window === 'undefined' ? EMPTY : (downloaded ??= load());

export const noDownloadedSets = () => EMPTY;

export function markDownloaded(setId: number): void {
  const next = new Set(downloadedSets()).add(setId);
  downloaded = next;
  try {
    localStorage.setItem(KEY, JSON.stringify([...next]));
  } catch {
    // Full or blocked: the check lasts this visit only.
  }
  for (const listener of listeners) listener();
}

/** Listens to this page's downloads and to other tabs' (the storage event). */
export function subscribeDownloaded(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    downloaded = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}
