import { readFile } from 'node:fs/promises';

import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { unzipSync } from 'fflate';

import { expect, test } from '../fixtures/csp-guard';

// "Descargar todos" asks the browser once (docs/decisions.md, osu!path 025): into a folder where
// there is a folder picker (Chromium, simulated here so no dialog opens), else one .zip at the
// end. Against a simulated mirror; the osu! API answers from the AlmeisZ snapshot.
const CORS = { 'access-control-allow-origin': '*', 'content-type': 'application/octet-stream' };

/** The mirrors give a small .osz per set, except an error page for `broken`. */
async function mirror(page: Page, broken?: number) {
  for (const url of ['https://osu.direct/api/d/*', 'https://api.nerinyan.moe/d/*']) {
    await page.route(url, (route) => {
      const setId = Number(route.request().url().split('/').pop());
      const body = setId === broken ? '<html>not found</html>' : `PK\u0003\u0004 set ${setId}`;
      return route.fulfill({ status: 200, headers: CORS, body });
    });
  }
}

/** Opens the style list with all but `pending` of its maps already downloaded, to keep it short. */
async function openWithPending(page: Page, pending: number) {
  await page.goto('/u/AlmeisZ');
  const panel = page.getByRole('tabpanel', { name: /^Para tu estilo/ });
  const links = panel.getByRole('list', { name: 'Para tu estilo' }).locator('a[href*="/mapas/"]');
  // The lists stream in after the profile: read them once they are there.
  await expect(links.first()).toBeVisible();
  const ids = await links.evaluateAll((links) =>
    links.map((link) => Number(/\/mapas\/(\d+)/.exec(link.getAttribute('href') ?? '')?.[1])),
  );
  await page.evaluate(
    (done) => localStorage.setItem('osu-path:downloaded', JSON.stringify(done)),
    ids.slice(pending),
  );
  await page.reload();
  await expect(panel.getByRole('button', { name: `Descargar todos (${pending})` })).toBeVisible();
  return { panel, pendingIds: ids.slice(0, pending) };
}

/** A folder picker that keeps what is written in window.written, or one the player cancels. */
function fakePicker(page: Page, canceled = false) {
  return page.addInitScript((cancel) => {
    const written: { name: string; head: string }[] = [];
    Object.assign(window, {
      written,
      showDirectoryPicker: async () => {
        if (cancel) throw new DOMException('The user aborted a request.', 'AbortError');
        return {
          getFileHandle: async (name: string) => ({
            createWritable: async () => {
              const chunks: Uint8Array[] = [];
              return new WritableStream<Uint8Array>({
                write: (chunk) => void chunks.push(chunk),
                close: () =>
                  void written.push({ name, head: String.fromCharCode(...chunks[0]!.slice(0, 2)) }),
              });
            },
          }),
        };
      },
    });
  }, canceled);
}

test('with a folder picker, asks for the folder once and writes each map into it', async ({
  page,
}) => {
  await fakePicker(page);
  await mirror(page);
  const { panel, pendingIds } = await openWithPending(page, 3);
  await expect(
    panel.getByText('Elige una carpeta, por ejemplo la de Songs de osu!.'),
  ).toBeVisible();

  await panel.getByRole('button', { name: 'Descargar todos (3)' }).click();
  await expect(panel.getByRole('status')).toHaveText('Listo: 3 mapas guardados en la carpeta.');
  const written = await page.evaluate(
    () => (window as unknown as { written: { name: string; head: string }[] }).written,
  );
  expect(written.map((file) => file.name.split(' ')[0])).toEqual(pendingIds.map(String));
  expect(written.every((file) => file.name.endsWith('.osz') && file.head === 'PK')).toBe(true);
  await expect(panel.getByRole('button', { name: 'Todos descargados' })).toBeDisabled();
});

test("doesn't start when the folder picker is canceled", async ({ page }) => {
  await fakePicker(page, true);
  let asked = 0;
  await page.route('https://osu.direct/**', (route) => (asked++, route.abort()));
  const { panel } = await openWithPending(page, 2);
  await panel.getByRole('button', { name: 'Descargar todos (2)' }).click();
  await expect(panel.getByRole('button', { name: 'Descargar todos (2)' })).toBeEnabled();
  await expect(panel.getByRole('status')).toHaveText('');
  expect(asked).toBe(0);
});

test('without a folder picker, downloads in the background and saves one .zip, listing what failed', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'showDirectoryPicker', { value: undefined, configurable: true }),
  );
  // The first pending set fails on every mirror.
  const { panel, pendingIds } = await openWithPending(page, 3).then(async (opened) => {
    await mirror(page, opened.pendingIds[0]);
    return opened;
  });
  await expect(panel.getByText(/Al terminar se guarda un \.zip/)).toBeVisible();

  await panel.getByRole('button', { name: 'Descargar todos (3)' }).click();
  await expect(panel.getByRole('status')).toHaveText(/^Listo: 2 mapas bajados \(\d+,\d\sMB\)\.$/);
  const failed = panel.getByRole('list', { name: 'Mapas que no se pudieron bajar' });
  await expect(failed.getByRole('link', { name: /^Enlace directo / })).toHaveAttribute(
    'href',
    `https://osu.direct/api/d/${pendingIds[0]}`,
  );

  const download = page.waitForEvent('download');
  await panel.getByRole('button', { name: 'Guardar .zip (2 mapas)' }).click();
  const zip = await download;
  expect(zip.suggestedFilename()).toBe('osu!path - Para tu estilo.zip');
  const files = unzipSync(new Uint8Array(await readFile(await zip.path())));
  expect(Object.keys(files).map((name) => name.split(' ')[0])).toEqual(
    pendingIds.slice(1).map(String),
  );
  // Saved: those two are downloaded now; the failed one is still pending.
  await expect(panel.getByRole('button', { name: 'Descargar todos (1)' })).toBeVisible();
});

for (const theme of ['dark', 'light'] as const) {
  test(`the end of a zip run, with what failed, has no axe violations in the ${theme} theme`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript((value) => {
      window.localStorage.setItem('theme', value);
      Object.defineProperty(window, 'showDirectoryPicker', {
        value: undefined,
        configurable: true,
      });
    }, theme);
    const { panel, pendingIds } = await openWithPending(page, 2);
    await mirror(page, pendingIds[0]);
    await panel.getByRole('button', { name: 'Descargar todos (2)' }).click();
    await expect(panel.getByRole('button', { name: 'Guardar .zip (1 mapa)' })).toBeVisible();

    const { violations } = await new AxeBuilder({ page })
      .include('#mapas')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    ).toEqual([]);
  });
}

test('shows the progress with the size, and can be canceled', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'showDirectoryPicker', { value: undefined, configurable: true }),
  );
  await mirror(page);
  const { panel } = await openWithPending(page, 4);
  await panel.getByRole('button', { name: 'Descargar todos (4)' }).click();
  await expect(panel.getByRole('status')).toHaveText(/^Bajando 2 de 4 · \d+(,\d)?\sMB$/);
  await panel.getByRole('button', { name: 'Cancelar' }).click();
  await expect(panel.getByRole('status')).toHaveText(/^Cancelado: [12] mapas? bajados? /);
  await expect(
    panel.getByRole('button', { name: /^Guardar \.zip \([12] mapas?\)$/ }),
  ).toBeVisible();
});
