import type { Logger } from '@/lib/logger';

/** What the API's middleware leaves in `c.var` for the handlers. */
export interface ApiEnv {
  Variables: {
    /** This request's correlation id: in every log line and every error response. */
    requestId: string;
    log: Logger;
  };
}
