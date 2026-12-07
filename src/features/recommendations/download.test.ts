import { describe, expect, it, vi } from 'vitest';

import { contentSecurityPolicy } from '@/lib/content-security-policy';

import { fetchOsz, fileName, isZip, MIRRORS, runQueue } from './download';

const zip = () => new Response(new Blob(['PK\u0003\u0004rest']));
const page = () => new Response('<html>rate limited</html>');

/** A queue run with instant pauses; `fails` are set ids whose download returns false. */
function run(setIds: number[], options: { skip?: number[]; fails?: number[] } = {}) {
  const controller = new AbortController();
  const progress: string[] = [];
  const started: number[] = [];
  const waits: number[] = [];
  const done = runQueue(setIds, {
    skip: new Set(options.skip),
    signal: controller.signal,
    onProgress: (current, total) => progress.push(`${current}/${total}`),
    download: async (id) => (started.push(id), !options.fails?.includes(id)),
    wait: async (ms) => void waits.push(ms),
  });
  return { done, progress, started, waits, controller };
}

describe('MIRRORS', () => {
  it('are all allowed by the CSP, or the browser would block the fetch', () => {
    const csp = contentSecurityPolicy({ nonce: 'n', dev: false, https: true, sentryOrigin: null });
    for (const mirror of MIRRORS) expect(csp).toContain(new URL(mirror(1)).origin);
  });
});

describe('isZip', () => {
  it('accepts a file that starts with PK and nothing else', async () => {
    expect(await isZip(new Blob(['PK\u0003\u0004']))).toBe(true);
    expect(await isZip(new Blob(['{"error":"not found"}']))).toBe(false);
    expect(await isZip(new Blob([]))).toBe(false);
  });
});

describe('fetchOsz', () => {
  it('takes the first mirror that gives a zip', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(zip());
    expect(await fetchOsz(1, undefined, fetcher)).not.toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0]?.[0]).toBe(MIRRORS[0](1));
  });

  it('goes to the next mirror on an error page, a bad status or a CORS failure', async () => {
    for (const first of [
      () => Promise.resolve(page()),
      () => Promise.resolve(new Response('', { status: 404 })),
      () => Promise.reject(new TypeError('Failed to fetch')),
    ]) {
      const fetcher = vi.fn<typeof fetch>().mockImplementationOnce(first).mockResolvedValue(zip());
      expect(await fetchOsz(1, undefined, fetcher)).not.toBeNull();
      expect(fetcher.mock.calls[1]?.[0]).toBe(MIRRORS[1](1));
    }
  });

  it('gives null when no mirror gives a zip', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(() => Promise.resolve(page()));
    expect(await fetchOsz(1, undefined, fetcher)).toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(MIRRORS.length);
  });

  it('stops at once when aborted, without trying the next mirror', async () => {
    const controller = new AbortController();
    const fetcher = vi.fn<typeof fetch>().mockImplementation(() => {
      controller.abort();
      return Promise.reject(new DOMException('aborted', 'AbortError'));
    });
    await expect(fetchOsz(1, controller.signal, fetcher)).rejects.toThrow('aborted');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});

describe('runQueue', () => {
  it('downloads one after another with a pause between each, not before the first', async () => {
    const { done, progress, started, waits } = run([1, 2, 3]);
    expect(await done).toEqual({ saved: 3, failed: 0, canceled: false });
    expect(started).toEqual([1, 2, 3]);
    expect(progress).toEqual(['1/3', '2/3', '3/3']);
    expect(waits).toEqual([1000, 1000]);
  });

  it('skips the sets already downloaded and the repeated ones, and counts only the rest', async () => {
    const { done, progress, started } = run([1, 2, 2, 3, 4], { skip: [2, 4] });
    expect(await done).toMatchObject({ saved: 2 });
    expect(started).toEqual([1, 3]);
    expect(progress).toEqual(['1/2', '2/2']);
  });

  it('does nothing when every set is already downloaded', async () => {
    const { done, started } = run([1, 2], { skip: [1, 2] });
    expect(await done).toEqual({ saved: 0, failed: 0, canceled: false });
    expect(started).toEqual([]);
  });

  it('keeps going after a map that fails, and counts it', async () => {
    const { done, started } = run([1, 2, 3], { fails: [2] });
    expect(await done).toEqual({ saved: 2, failed: 1, canceled: false });
    expect(started).toEqual([1, 2, 3]);
  });

  it('stops when canceled, without starting the next map', async () => {
    const controller = new AbortController();
    const started: number[] = [];
    const result = await runQueue([1, 2, 3], {
      skip: new Set(),
      signal: controller.signal,
      onProgress: () => {},
      download: async (id) => {
        started.push(id);
        if (id === 2) controller.abort(); // canceled while the second downloads
        return true;
      },
      wait: async () => {},
    });
    expect(result).toEqual({ saved: 2, failed: 0, canceled: true });
    expect(started).toEqual([1, 2]);
  });

  it('counts a download cut by the cancel as canceled, not as failed', async () => {
    const controller = new AbortController();
    const result = await runQueue([1, 2], {
      skip: new Set(),
      signal: controller.signal,
      onProgress: () => {},
      download: async () => {
        controller.abort();
        throw new DOMException('aborted', 'AbortError');
      },
      wait: async () => {},
    });
    expect(result).toEqual({ saved: 0, failed: 0, canceled: true });
  });
});

describe('fileName', () => {
  it('drops what a file system refuses', () => {
    expect(fileName(499809, 'Collision Chaos "P" mix')).toBe('499809 Collision Chaos P mix.osz');
    expect(fileName(1, 'a/b: c?')).toBe('1 ab c.osz');
  });
});
