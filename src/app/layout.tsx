import './globals.css';

import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { headers } from 'next/headers';
import { ThemeProvider } from 'next-themes';
import type { ReactNode } from 'react';

import { SITE } from '@/config/site';
import { NONCE_HEADER } from '@/lib/content-security-policy';
import { cn } from '@/lib/utils';

const sans = Geist({ subsets: ['latin'], variable: '--font-sans' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: { default: SITE.name, template: `%s · ${SITE.name}` },
  description: SITE.description,
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  // The proxy's nonce for this request (src/proxy.ts). Reading it renders
  // every page per request, which a nonce needs.
  const nonce = (await headers()).get(NONCE_HEADER) ?? undefined;

  return (
    // next-themes sets the theme's class on <html> before React hydrates.
    <html lang='es-CO' className={cn(sans.variable, mono.variable)} suppressHydrationWarning>
      <body>
        <ThemeProvider
          nonce={nonce}
          attribute='class'
          defaultTheme='system'
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
