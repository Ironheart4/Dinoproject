# Privacy module

POPIA-facing self-service features: consent evidence, personal-data export and
access/correction/deletion request tracking.

## Routes

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/privacy/consents` | authenticated | Current marketing consent and notice-acknowledgement state. |
| PUT | `/api/privacy/consents` | authenticated | Record marketing consent and, after OAuth onboarding, the privacy-notice acknowledgement. |
| GET | `/api/privacy/export` | authenticated | Download the caller's personal data as a JSON attachment. |
| GET | `/api/privacy/requests` | authenticated | List the caller's privacy requests (internal notes excluded). |
| POST | `/api/privacy/requests` | authenticated | Submit an access, correction or deletion request. |
| GET | `/api/privacy/requests/:id` | authenticated | Read one of the caller's requests. |
| GET | `/api/privacy/admin/requests` | admin | List requests with user and internal notes. |
| PATCH | `/api/privacy/admin/requests/:id` | admin | Update status, user-visible response, internal note and actions taken. |

## Security rules

- The data subject is always `req.user.id` from the verified Supabase JWT.
- No route accepts a user id from the body, query or path.
- The export is generated in memory and sent with `Cache-Control: no-store`; no
  public file is written.
- Passwords, tokens, API keys, payment credentials, PayPal references and other
  users' data are excluded. Internal request notes are never returned to users.
- Admin routes require `authMiddleware` **and** `adminMiddleware`.

## Database

Two tables must be migrated before these routes are used in production:

- `privacy_consents`
- `privacy_requests`

The Prisma models are in `prisma/schema.prisma`. Do not run `prisma db push`
against production without owner review and a backup.
