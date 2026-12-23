import type { AdminEnv } from "./access.ts";

export interface Env extends AdminEnv {
  DB: D1Database;
  /** "admin" on the admin Worker; unset on the guest Worker, which never serves /admin. */
  ROLE?: string;
  /** Where guests' Personal Links live, e.g. "https://rsvpi.rsvpi-app.workers.dev". Admin Worker only. */
  GUEST_BASE_URL?: string;
  /** R2 bucket for host-uploaded images (src/media.ts). Optional so the app runs without it. */
  MEDIA?: R2Bucket;
}
