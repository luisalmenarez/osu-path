import { describe, expect, it } from 'vitest';

import { breadcrumbList, inlineJson } from './breadcrumbs';

describe('breadcrumbList', () => {
  it('numbers the steps from 1 with absolute addresses, the page last', () => {
    const list = breadcrumbList(
      [
        { label: 'Inicio', href: '/' },
        { label: 'AlmeisZ', href: '/u/AlmeisZ' },
        { label: 'Cercanos y meta', href: '/u/AlmeisZ/cercanos' },
      ],
      'https://osu-path.vercel.app',
    );
    expect(list).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Inicio', item: 'https://osu-path.vercel.app/' },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'AlmeisZ',
          item: 'https://osu-path.vercel.app/u/AlmeisZ',
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: 'Cercanos y meta',
          item: 'https://osu-path.vercel.app/u/AlmeisZ/cercanos',
        },
      ],
    });
  });

  it('keeps an encoded name encoded', () => {
    const [, player] = breadcrumbList(
      [
        { label: 'Home', href: '/en' },
        { label: '- ice -', href: '/en/u/-%20ice%20-' },
      ],
      'http://localhost:3000',
    ).itemListElement;
    expect(player?.item).toBe('http://localhost:3000/en/u/-%20ice%20-');
  });
});

describe('inlineJson', () => {
  it("can't close the script tag it sits in", () => {
    expect(inlineJson({ name: '</script><b>' })).toBe('{"name":"\\u003c/script>\\u003cb>"}');
    expect(JSON.parse(inlineJson({ name: '</script>' }))).toEqual({ name: '</script>' });
  });
});
