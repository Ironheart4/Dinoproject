# Auth module

Registration, login, token refresh, logout and "who am I". Supabase Auth owns passwords and tokens
(behind the `AuthProvider` interface); our `users` table owns the role and profile.

| Layer | File |
|---|---|
| Schemas | `Auth.schemas.ts` |
| Repository | `Auth.repository.ts` |
| Service | `Auth.service.ts` |
| Controller | `Auth.controller.ts` |
| Routes | `Auth.routes.ts` |

Routes (see `docs/api-reference.md`):
- `POST /api/auth/register`, `POST /api/auth/login` (public, rate limited)
- `POST /api/auth/logout`, `POST /api/auth/refresh` (public)
- `GET /api/auth/me` (user)
- `DELETE /api/auth/account` (authenticated self-service account deletion)

Rules:
- Registration checks, in order: name, email and password present; password at least 6 characters; email contains `@`;
  name at most 100 characters (database limit).
- An `AFTER INSERT` trigger on `auth.users` normally creates the `public.users` profile with the same UUID. The
  application treats profile creation as idempotent (`AuthRepository.findOrCreateUser`): a duplicate insert is loaded
  by the Auth UUID instead of being treated as a registration failure. Existing names, profile fields and roles are
  never overwritten.
- The browser sends its Supabase access token to `POST /api/auth/register` after sign-up. The backend then uses the
  verified Auth UUID and does not run a second `signUp`. Direct clients without a token still use the Supabase sign-up
  path and the same idempotent profile creation.
- OAuth users (Google, Facebook) are provisioned by the database trigger and loaded on the first
  authenticated request; no client-supplied provider metadata is required. A null or empty display name
  is filled once from verified provider metadata; a stored name is never replaced.
- Logout is a stateless acknowledgement. The browser calls Supabase `signOut()` to revoke its refresh token;
  access tokens are stateless JWTs and stay valid until they expire.
- The `authMiddleware` (`middleware/auth.ts`) verifies the bearer token through `AuthProvider` and loads or creates the
  profile through `AuthRepository`. It also copies registration privacy metadata from Supabase once, without
  overwriting existing consent rows.
- Account deletion uses the service-role Supabase client to delete the Auth user, deletes explicit child rows in one
  transaction (live foreign keys may not cascade), removes the stored profile picture, and keeps only a de-identified
  `users` tombstone when `privacy_requests` records must be retained. The last remaining admin and users with an active
  paid subscription cannot be deleted. Only `DELETE /api/auth/account` accepts a `deleted` tombstone so an interrupted
  upstream deletion can be retried; every other authenticated route rejects it without restoring name or consent data.
