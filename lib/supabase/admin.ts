import { createClient } from "@supabase/supabase-js";

// ⚠️  Service-role client — bypasses ALL Row Level Security.
// Import this file ONLY from server-side code: API Routes, Server Actions.
// NEVER import from client components or any file that ships to the browser.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);
