// vite-env.d.ts — Vite environment type definitions (frontend)
// Notes: extend `ImportMetaEnv` with client-side environment variables like `VITE_API_URL`
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_ANON_KEY: string
  readonly VITE_TURNSTILE_SITE_KEY: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
