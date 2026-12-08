import './globals.css';

import { Analytics } from '@vercel/analytics/next';
import type { Metadata } from 'next';
import { Fredoka, Geist_Mono, Nunito } from 'next/font/google';
import { headers } from 'next/headers';
import { ThemeProvider } from 'next-themes';
import type { ReactNode } from 'react';

import { SITE } from '@/config/site';
import { NONCE_HEADER } from '@/lib/content-security-policy';
import { FX_SCRIPT } from '@/lib/debug-fx';
import { env } from '@/lib/env';
import { LANGUAGE_TAG } from '@/lib/i18n/locales';
import { requestLocale } from '@/lib/i18n/request';
import { cn } from '@/lib/utils';

// Fredoka for titles and figures, Nunito for text (docs/design/README.md).
const heading = Fredoka({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-fredoka',
});
const sans = Nunito({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
  variable: '--font-nunito',
});
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  // The base of the absolute URLs that link previews need (the Open Graph image).
  metadataBase: new URL(env.SITE_URL),
  title: { default: SITE.name, template: `%s · ${SITE.name}` },
  description: SITE.description,
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  // The proxy's nonce for this request (src/proxy.ts). Reading it renders
  // every page per request, which a nonce needs.
  const nonce = (await headers()).get(NONCE_HEADER) ?? undefined;
  // The proxy's language for this request: /en/… in English, everything else in Spanish.
  const locale = await requestLocale();

  return (
    // next-themes sets the theme's class on <html> before React hydrates.
    <html
      lang={LANGUAGE_TAG[locale]}
      className={cn(heading.variable, sans.variable, mono.variable)}
      suppressHydrationWarning
    >
      <body>
        {/* ?fx=… turns effects off to find which one flickers on a given screen (docs/DESIGN.md). */}
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: FX_SCRIPT }} />
        <ThemeProvider
          nonce={nonce}
          attribute='class'
          // Dark by default; the choice is kept in localStorage, and next-themes' script sets the
          // class before the first paint, so the page never flashes the other theme.
          defaultTheme='dark'
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
        {/* Page views without cookies (README). Vercel serves the script, so it counts only there. */}
        <Analytics />
      </body>
    </html>
  );
}
