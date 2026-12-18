import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "../../config/env";

/**
 * Server clients must not keep browser-style session state. In particular,
 * `signOut()` on a shared client has no per-request context and could affect
 * another request. The backend verifies tokens explicitly instead.
 */
const serverAuthOptions = {
  persistSession: false,
  autoRefreshToken: false,
  detectSessionInUrl: false,
};

/** Anonymous client: used to verify user tokens and run sign-in/sign-up. */
export const supabase: SupabaseClient = createClient(env.supabaseUrl, env.supabaseAnonKey, {
  auth: serverAuthOptions,
});

/** Service-role client: used for server-side Storage and Auth admin operations. Never expose it to the browser. */
export const supabaseAdmin: SupabaseClient = createClient(env.supabaseUrl, env.supabaseServiceKey, {
  auth: serverAuthOptions,
});

/** Storage-facing name for the same service-role client. */
export const supabaseStorage: SupabaseClient = supabaseAdmin;
