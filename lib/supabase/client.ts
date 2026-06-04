import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/supabase";

// ── Safe stub returned when env vars are absent ───────────────────────────────
// Chains return `this` so callers don't crash; terminal methods return empty data.
function makeStub(): ReturnType<typeof createBrowserClient<Database>> {
  const empty = { data: null, error: { message: "Supabase not configured" } };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const chain: any = new Proxy({}, {
    get(_t, prop) {
      // Terminal async methods
      if (["single", "maybeSingle"].includes(prop as string))
        return () => Promise.resolve(empty);
      // Anything else: return a function that returns the chain (for .select().eq().order()…)
      return (..._args: unknown[]) => chain;
    },
  });
  return {
    from: () => chain,
    rpc: () => Promise.resolve(empty),
    auth: {
      getSession:          () => Promise.resolve({ data: { session: null }, error: null }),
      onAuthStateChange:   (cb: (e: string, s: null) => void) => { cb("SIGNED_OUT", null); return { data: { subscription: { unsubscribe: () => {} } } }; },
      signInWithPassword:  () => Promise.resolve({ data: null, error: { message: "Supabase not configured" } }),
      signOut:             () => Promise.resolve({ error: null }),
      updateUser:          () => Promise.resolve({ data: null, error: { message: "Supabase not configured" } }),
    },
  } as unknown as ReturnType<typeof createBrowserClient<Database>>;
}

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    console.warn(
      "[Supabase] NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY is missing.\n" +
      "Check that .env.local exists, is UTF-8 encoded, and the server was restarted after changes."
    );
    return makeStub();
  }

  return createBrowserClient<Database>(url, key);
}
