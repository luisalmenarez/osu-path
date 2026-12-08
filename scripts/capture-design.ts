/*
 * The design's screenshots (docs/design/capturas/, out of git): home, AlmeisZ's page, their
 * nearby players, their recent plays and their progress, AlmeisZ vs SCT_WyZN, the map catalog and a map's page at 1440 and 390 px, dark
 * and light, and in English (dark), plus the comparison's Open Graph image. "mi-perfil" is AlmeisZ's
 * page with "mi perfil" saved and its menu open (osu!path 026); "practica" is their practice list
 * with "mi perfil" saved: fill it first (Practicar on a few maps) or it shows the empty state. The
 * catalog, progress and practice pages need the database with its seed (bun run db:deploy);
 * "progreso-demo" is SCT_WyZN's, whose history only exists in a database where a few weeks of it
 * were kept. Run against the app with the osu! snapshot:
 *   OSU_API_MOCK=true bun run dev   (or a production build)
 *   bun scripts/capture-design.ts [http://localhost:3000] [only captures whose name has this]
 * It fails on console errors and on a page wider than the viewport.
 */
import { writeFile } from 'node:fs/promises';

import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://localhost:3000';
const only = process.argv[3] ?? '';
const COMPARE = '/comparar/AlmeisZ/SCT_WyZN';
let taken = 0;
const out = 'docs/design/capturas';
const problems: string[] = [];
const browser = await chromium.launch();

async function shot(
  name: string,
  path: string,
  width: number,
  theme: 'dark' | 'light',
  locale = 'es-CO',
  me = false,
) {
  if (!name.includes(only)) return;
  // A browser in the page's language, so the proxy doesn't send it to the other one.
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    colorScheme: theme,
    locale,
  });
  await context.addInitScript((value) => window.localStorage.setItem('theme', value), theme);
  if (me) await context.addCookies([{ name: 'osu-path-me', value: '33426458:AlmeisZ', url: base }]);
  const page = await context.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`${name}: ${m.text().slice(0, 200)}`);
  });
  await page.goto(base + path, { waitUntil: 'load' });
  const ready = /\/(cercanos|recientes|practica)$/.test(path)
    ? page.getByRole('listitem')
    : path.endsWith('/progreso')
      ? page.getByRole('slider')
      : page.getByRole('tab');
  if (path.includes('/u/')) await ready.first().waitFor({ timeout: 60_000 });
  if (path.includes('/comparar/')) {
    await page.locator('section[aria-busy]').waitFor({ state: 'detached', timeout: 60_000 });
  }
  // The covers load lazily, near the viewport: walk the page so the full-page shot has them all.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState('networkidle');
  // The menu open on the profile; the practice list shows the page itself.
  if (me && !path.endsWith('/practica'))
    await page.getByRole('banner').getByRole('button', { name: 'AlmeisZ' }).click();
  await page.waitForTimeout(1_500);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  if (overflow > 0) problems.push(`${name}: ${overflow}px wider than the viewport`);
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  taken += 1;
  await context.close();
}

for (const width of [1440, 390]) {
  for (const theme of ['dark', 'light'] as const) {
    const suffix = `${theme === 'dark' ? 'oscuro' : 'claro'}-${width}`;
    await shot(`inicio-${suffix}`, '/', width, theme);
    await shot(`jugador-${suffix}`, '/u/AlmeisZ', width, theme);
    await shot(`mi-perfil-${suffix}`, '/u/AlmeisZ', width, theme, 'es-CO', true);
    await shot(`cercanos-${suffix}`, '/u/AlmeisZ/cercanos', width, theme);
    await shot(`recientes-${suffix}`, '/u/AlmeisZ/recientes', width, theme);
    await shot(`progreso-${suffix}`, '/u/AlmeisZ/progreso', width, theme);
    await shot(`progreso-demo-${suffix}`, '/u/SCT_WyZN/progreso', width, theme);
    await shot(`practica-${suffix}`, '/u/AlmeisZ/practica', width, theme, 'es-CO', true);
    await shot(`comparar-${suffix}`, COMPARE, width, theme);
    await shot(`mapas-${suffix}`, '/mapas', width, theme);
    await shot(`mapa-${suffix}`, '/mapas/770300', width, theme);
  }
  await shot(`inicio-en-oscuro-${width}`, '/en', width, 'dark', 'en-US');
  await shot(`jugador-en-oscuro-${width}`, '/en/u/AlmeisZ', width, 'dark', 'en-US');
  await shot(`mi-perfil-en-oscuro-${width}`, '/en/u/AlmeisZ', width, 'dark', 'en-US', true);
  await shot(`cercanos-en-oscuro-${width}`, '/en/u/AlmeisZ/cercanos', width, 'dark', 'en-US');
  await shot(`practica-en-oscuro-${width}`, '/en/u/AlmeisZ/practica', width, 'dark', 'en-US', true);
  await shot(`recientes-en-oscuro-${width}`, '/en/u/AlmeisZ/recientes', width, 'dark', 'en-US');
  await shot(`progreso-en-oscuro-${width}`, '/en/u/AlmeisZ/progreso', width, 'dark', 'en-US');
  await shot(`comparar-en-oscuro-${width}`, `/en${COMPARE}`, width, 'dark', 'en-US');
}
// The link's preview: the image the page's og:image points to.
for (const [name, path] of [
  ['og-comparar', COMPARE],
  ['og-comparar-en', `/en${COMPARE}`],
] as const) {
  if (!name.includes(only)) continue;
  const page = await browser.newPage({ locale: path.startsWith('/en') ? 'en-US' : 'es-CO' });
  await page.goto(base + path);
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  const response = await page.request.get(base + new URL(image ?? '').pathname);
  if (!response.ok()) problems.push(`${name}: ${response.status()}`);
  await writeFile(`${out}/${name}.png`, await response.body());
  taken += 1;
  await page.close();
}
await browser.close();
if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`${taken} captures in ${out}`);
