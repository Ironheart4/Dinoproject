-- ============================================================================
-- 2026-12-02 — Create privacy_consents and privacy_requests
-- ============================================================================
-- Context:
--   The POPIA privacy dashboard queries public.privacy_consents and
--   public.privacy_requests through Prisma. Those tables were never created in
--   the configured Supabase database: only the older PascalCase tables
--   ("PrivacyConsent", "PrivacyRequest") exist. Prisma therefore throws
--   P2021 ("table does not exist") and the API returns 500, which the frontend
--   shows as "Internal server error".
--
-- This script is additive only:
--   * creates the two missing tables with the columns/indexes Prisma expects
--   * enables RLS and adds the same read-own/submit-own posture as the rest of
--     the public schema
--   * does NOT modify or drop existing tables or data
--
-- Apply with:
--   npx prisma db execute --file prisma/sql/2026-12-02-create-privacy-tables.sql --schema prisma/schema.prisma
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- privacy_consents — append-only consent history (one row per event)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.privacy_consents (
  id             SERIAL PRIMARY KEY,
  user_id        UUID NOT NULL,
  consent_type   VARCHAR(50) NOT NULL,
  granted        BOOLEAN NOT NULL,
  policy_version VARCHAR(50) NOT NULL,
  source         VARCHAR(50) NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  withdrawn_at   TIMESTAMPTZ,
  CONSTRAINT privacy_consents_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public.users(id)
    ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS privacy_consents_user_id_consent_type_idx
  ON public.privacy_consents (user_id, consent_type);

-- ----------------------------------------------------------------------------
-- privacy_requests — access / correction / deletion workflow
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.privacy_requests (
  id            SERIAL PRIMARY KEY,
  user_id       UUID NOT NULL,
  type          VARCHAR(20) NOT NULL,
  status        VARCHAR(30) NOT NULL DEFAULT 'submitted',
  details       TEXT NOT NULL,
  user_note     TEXT,
  internal_note TEXT,
  action_taken  TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at  TIMESTAMPTZ,
  CONSTRAINT privacy_requests_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public.users(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT privacy_requests_type_check
    CHECK (type IN ('access', 'correction', 'deletion')),
  CONSTRAINT privacy_requests_status_check
    CHECK (status IN ('submitted', 'in_review', 'awaiting_user', 'completed', 'rejected'))
);

CREATE INDEX IF NOT EXISTS privacy_requests_user_id_idx
  ON public.privacy_requests (user_id);

CREATE INDEX IF NOT EXISTS privacy_requests_status_idx
  ON public.privacy_requests (status);

-- ----------------------------------------------------------------------------
-- Row Level Security — every public table has RLS enabled
-- ----------------------------------------------------------------------------
ALTER TABLE public.privacy_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.privacy_requests ENABLE ROW LEVEL SECURITY;

-- Consent history: users read their own rows and may only change the marketing
-- consent flag. The backend writes all consent evidence as the table owner.
DROP POLICY IF EXISTS privacy_consents_read_own ON public.privacy_consents;
CREATE POLICY privacy_consents_read_own ON public.privacy_consents
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS privacy_consents_update_own ON public.privacy_consents;
CREATE POLICY privacy_consents_update_own ON public.privacy_consents
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND consent_type = 'marketing_email');

-- Requests: users read and submit their own; clients cannot update or delete.
DROP POLICY IF EXISTS privacy_requests_read_own ON public.privacy_requests;
CREATE POLICY privacy_requests_read_own ON public.privacy_requests
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS privacy_requests_submit_own ON public.privacy_requests;
CREATE POLICY privacy_requests_submit_own ON public.privacy_requests
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- Grants (Supabase default privileges usually cover these; explicit is safer)
-- ----------------------------------------------------------------------------
GRANT SELECT ON public.privacy_consents TO authenticated;
GRANT UPDATE (granted, withdrawn_at) ON public.privacy_consents TO authenticated;
GRANT SELECT ON public.privacy_requests TO authenticated;
GRANT INSERT ON public.privacy_requests TO authenticated;

GRANT ALL ON public.privacy_consents TO service_role;
GRANT ALL ON public.privacy_requests TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.privacy_consents_id_seq TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.privacy_requests_id_seq TO service_role;

COMMIT;
