/** A step of a page's breadcrumb: its name and its address without the site (with the language). */
export type Crumb = { label: string; href: string };

/**
 * The breadcrumb as schema.org's BreadcrumbList, for search engines: every step with its absolute
 * address, the page itself last (https://developers.google.com/search/docs/appearance/structured-data/breadcrumb).
 */
export function breadcrumbList(crumbs: Crumb[], siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.label,
      item: new URL(crumb.href, siteUrl).href,
    })),
  };
}

/** JSON for an inline <script>: a "</script>" inside a name can't close the tag. */
export const inlineJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');
