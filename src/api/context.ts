import type { Role } from '@/config/permissions';
import type { Logger } from '@/lib/logger';

/** What the API's middleware leaves in `c.var` for the handlers. */
export interface ApiEnv {
  Variables: {
    /** This request's correlation id: in every log line and every error response. */
    requestId: string;
    log: Logger;
  };
}

/** Who is calling: only what handlers and permission checks need, never the record. */
export interface ApiUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

/** How the caller proved who they are. Never the secret itself. */
export type Credential =
  { type: 'session'; sessionId: string } | { type: 'api-key'; keyId: string };

/** A route behind requireSession (src/api/middleware/session.ts). */
export interface AuthedEnv {
  Variables: ApiEnv['Variables'] & { user: ApiUser; credential: Credential };
}
