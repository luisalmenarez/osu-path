import { expect, test } from '../fixtures/csp-guard';

// A link out of the site (osu!, a mirror) opens a new tab, without this page as its opener nor
// as its referrer, and tells screen readers so; a link inside the site stays in the tab. The osu!
// API answers from the AlmeisZ and SCT_WyZN snapshots; /mapas/1 is a set outside the catalog,
// whose page links to osu!.
// With how many external links at least, so a page that lost them doesn't pass empty.
const PAGES = [
  ['/', 0],
  ['/u/AlmeisZ', 10], // the top plays
  ['/mapas', 0],
  ['/mapas/770300', 1], // "Ver en osu!"
  ['/mapas/1', 1],
  ['/comparar/AlmeisZ/SCT_WyZN', 0],
  ['/u/AlmeisZ/cercanos', 0],
] as const;

for (const [path, external] of PAGES) {
  test(`${path}: external links open a new tab, internal ones don't`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('banner')).toBeVisible();

    const links = await page.locator('a[href]').evaluateAll((anchors) =>
      anchors.map((a) => {
        const link = a as HTMLAnchorElement;
        return {
          href: link.href,
          external: link.origin !== location.origin,
          target: link.target,
          rel: link.rel.split(/\s+/).sort().join(' '),
          text: link.textContent ?? '',
        };
      }),
    );
    expect(links.filter((link) => link.external).length).toBeGreaterThanOrEqual(external);
    const wrong = links
      .filter((link) =>
        link.external
          ? link.target !== '_blank' ||
            link.rel !== 'noopener noreferrer' ||
            !link.text.includes('(se abre en una pestaña nueva)')
          : link.target === '_blank',
      )
      .map((link) => `${link.href} target=${link.target} rel=${link.rel}`);
    expect(wrong).toEqual([]);
  });
}
