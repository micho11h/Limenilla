/**
 * Data Service Configuration
 *
 * CURRENT MODE: SUPABASE — all data is persisted in the Supabase database.
 *
 * All service files in /services/*.ts now use Supabase queries.
 * Legacy localStorage implementations were overwritten as part of the migration.
 *
 * Required env vars in .env.local:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY
 *   SUPABASE_SERVICE_ROLE_KEY   (server-side admin routes only)
 */

export const DATA_MODE = "supabase" as const;
