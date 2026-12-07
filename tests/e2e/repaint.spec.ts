import { expect, test } from '../fixtures/csp-guard';

// The site's flicker (docs/decisions.md, osu!path 027): an endless animation on an SVG element
// restyles, lays out and repaints every frame, and an SVG noise filter over the page repaints on
// scroll. The endless rings run on HTML boxes, which the GPU animates alone, and the grain is a PNG.
const PAGES = ['/', '/u/AlmeisZ/cercanos', '/comparar/AlmeisZ/SCT_WyZN', '/mapas'] as const;

for (const path of PAGES) {
  test(`${path} animates no SVG element and filters no noise`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.locator('feTurbulence')).toHaveCount(0);

    const endless = await page.evaluate(() =>
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getTiming().iterations === Infinity)
        .map((animation) => {
          const target = (animation.effect as KeyframeEffect).target;
          return target instanceof SVGElement ? `svg:${target.tagName}` : 'html';
        }),
    );
    // The logo's ring at least: an empty list would prove nothing.
    expect(endless.length).toBeGreaterThan(0);
    expect(endless.filter((target) => target !== 'html')).toEqual([]);
  });

  // A backdrop-filter flickered on scroll in Brave with screens through a DisplayLink dock
  // (docs/decisions.md, osu!path 029): the header is nearly opaque instead.
  test(`${path} blurs nothing behind any element`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('banner')).toBeVisible();
    const blurred = await page.evaluate(() =>
      [...document.querySelectorAll('*'), document.documentElement]
        .filter((element) => getComputedStyle(element).backdropFilter !== 'none')
        .map((element) => `${element.tagName} ${element.className}`.slice(0, 80)),
    );
    expect(blurred).toEqual([]);
  });
}

test('an endless ring out of the viewport pauses', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto('/u/AlmeisZ/cercanos');
  await expect(page.getByRole('listitem').first()).toBeVisible();

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  // The approach rings of the player's place, in the card's corner.
  // The shown one: while the page streams, React keeps a hidden copy of what comes next.
  const ring = page.locator('section[aria-label] .animate-approach').filter({ visible: true });
  const box = ring.locator('..');
  await expect(box).toHaveAttribute('data-offscreen');
  await expect(ring).toHaveCSS('animation-play-state', 'paused');

  await box.scrollIntoViewIfNeeded();
  await expect(box).not.toHaveAttribute('data-offscreen');
  await expect(ring).toHaveCSS('animation-play-state', 'running');
});
