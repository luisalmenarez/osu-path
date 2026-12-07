import type { init } from '@sentry/nextjs';

type DataCollection = NonNullable<Parameters<typeof init>[0]['dataCollection']>;

/*
 * What Sentry may collect, for the server and the browser alike. Sentry 11
 * replaced sendDefaultPii with this, and its defaults collect user fields,
 * cookies, headers and bodies. The standard keeps personal data out of every
 * tool (standard v2.1, section 11), so everything that can carry it is off.
 * The error, its stack trace and the URL path are what Sentry still gets.
 */
export const SENTRY_DATA_COLLECTION: DataCollection = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  stackFrameVariables: false,
};

/** One in ten requests traced: enough to see slow routes on the free plan. */
export const SENTRY_TRACES_SAMPLE_RATE = 0.1;
