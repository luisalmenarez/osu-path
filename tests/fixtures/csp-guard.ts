import { type Browser, type BrowserContext, expect, test as base } from '@playwright/test';

/*
 * The E2E specs' `test`: it fails a test when any of its pages broke the
 * Content-Security-Policy (src/lib/content-security-policy.ts), reported or
 * enforced, so a new inline script or a new origin can't slip in. ESLint
 * keeps the specs importing `test` from here.
 */

/** Reports every violation of the page's own document to the test; a frame from another origin has its own policy. */
const LISTENER = `
  if (window.top === window) {
    document.addEventListener("securitypolicyviolation", (e) => {
      let blocked = e.blockedURI;
      try { blocked = new URL(e.blockedURI).origin; } catch {}
      let source = e.sourceFile;
      try { source = new URL(e.sourceFile).pathname; } catch {}
      window.__cspViolation(e.effectiveDirective + " blocked " + (blocked || "?") + " on " + location.pathname +
        " (" + (source || "?") + ":" + e.lineNumber + ", " + e.disposition + ")");
    });
  }
`;

/** The contexts already watched: Playwright's `browser.newPage` opens its context through `browser.newContext`. */
const watched = new WeakSet<BrowserContext>();

async function watch(context: BrowserContext, violations: string[]): Promise<void> {
  if (watched.has(context)) return;
  watched.add(context);
  await context.exposeBinding('__cspViolation', (_source, violation: string) => {
    violations.push(violation);
  });
  await context.addInitScript({ content: LISTENER });
}

export const test = base.extend<{ cspGuard: void }>({
  cspGuard: [
    async ({ context, browser }, runTest) => {
      const violations: string[] = [];
      await watch(context, violations);

      // A spec that opens a context or a page of its own (a second person
      // signing in) is watched too.
      const { newContext, newPage } = browser;
      browser.newContext = async (...args: Parameters<Browser['newContext']>) => {
        const created = await newContext.apply(browser, args);
        await watch(created, violations);
        return created;
      };
      browser.newPage = async (...args: Parameters<Browser['newPage']>) => {
        const page = await newPage.apply(browser, args);
        await watch(page.context(), violations);
        return page;
      };

      try {
        await runTest();
      } finally {
        browser.newContext = newContext;
        browser.newPage = newPage;
      }
      expect(violations, 'Content-Security-Policy violations').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
