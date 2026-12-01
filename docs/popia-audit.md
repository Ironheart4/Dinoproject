# DinoProject POPIA Audit — Stage 1 (Existing System)

**Status:** Pre-implementation audit. No application code, database schema or production configuration was changed before this document was written.

**Scope reviewed:** Express/Prisma backend (`app.ts`, `main.ts`, `modules/`, `middleware/`, `infrastructure/`, `config/`, `prisma/schema.prisma`), public React frontend (`frontend/src`), private admin app (`Dinoproject-admin/src`), environment examples, route-contract tests, and repository documentation. `.env` files and live provider dashboards were deliberately not read.

**Important limitation:** This is a technical and documentary assessment, not legal advice or a compliance certification. Lawful bases, retention periods and cross-border adequacy must be confirmed by the owner and a qualified South African privacy lawyer.

---

## 1. Executive summary

DinoProject already has useful privacy foundations: authentication is delegated to Supabase, passwords are never stored by the application, the backend scopes most personal-data reads to the authenticated user, admin endpoints are role-protected, Helmet and CORS are configured, and a privacy page exists.

The main gaps are:

1. The privacy page mixes privacy and contract terms, contains statements that are broader than the implementation (for example "analytics" and "all data encrypted at rest"), and does not provide a POPIA-specific rights/complaint process.
2. There is no self-service access/export, correction or deletion workflow, and no tracked privacy-request process.
3. Registration collects personal information without an in-context privacy notice, mandatory/optional explanation or consent evidence.
4. Retention is not defined anywhere. There is no account-deletion implementation and no evidence that deleting a Supabase Auth user would clean up the application tables, forum content or storage objects.
5. Row Level Security (RLS) policies are not present in this repository and therefore cannot be verified. The backend uses a direct PostgreSQL connection through Prisma, which may bypass RLS depending on the database role.
6. The forum API is public and returns author names and user IDs. Profile pictures are stored in a public storage bucket.
7. Cross-border processing (Supabase, Vercel, Render, PayPal, Hugging Face, Google Fonts, external image hosts) is not documented or assessed under POPIA section 72.
8. Children's data is a material unresolved risk because the platform is education-focused, has no age gate, and POPIA sections 34–35 restrict processing children's personal information.

---

## 2. Data-processing inventory

Legend for lawful basis: **Assessed** means a candidate basis is identified for owner/legal review. It is **not** a legal determination.

### 2.1 Account registration and authentication

| Item | Detail |
|---|---|
| Information collected | Name, email address, password; Supabase user ID; email-verification state; session tokens; optional marketing preference (to be added). |
| Where collected | Registration form (`frontend/src/pages/Login.tsx`) → Supabase Auth (`supabase.auth.signUp`) → backend `POST /api/auth/register` → local `users` row. Login → Supabase Auth. |
| Purpose | Create and authenticate an account; display the user's name; link the user to their profile, scores, favourites and forum content. |
| Candidate lawful basis | Performance of a contract / steps to enter a contract (POPIA s11(1)(b)). Marketing email, if introduced, requires consent (s11(1)(a)). |
| Storage | Supabase `auth.users` (email, password hash, metadata); Supabase sessions; application `public.users` (`id`, `name`, `bio`, `profile_pic`, `role`, `created_at`). Browser `localStorage` holds the Supabase session and a copied `token` value. |
| Recipients / operators | Supabase (auth and database); Render (backend hosting and logs); Vercel (frontend hosting). |
| Retention | **Not defined.** Supabase Auth users and `public.users` rows persist until manually removed. No deletion workflow exists. |
| Existing security | Supabase-managed password hashing; JWT verification on protected routes; auth rate limiting (10 attempts / 15 min); Helmet; CORS allow-list; generic "Invalid credentials" response. |
| Outstanding risks | No privacy notice at collection; no consent evidence; no account deletion; email change and password reset are not exposed in the UI; tokens stored in `localStorage` (XSS exposure); admin and user tokens use separate localStorage keys. |

### 2.2 User profile

| Item | Detail |
|---|---|
| Information collected | Display name (max 100), optional bio, optional profile picture, role (`user`/`admin`), account creation date. |
| Where collected | Dashboard profile tab and `PUT /api/user/profile`; profile picture upload `POST /api/user/profile-pic`. |
| Purpose | Personalise the account and forum identity; display profile picture. |
| Candidate lawful basis | Contract (s11(1)(b)); optional bio/picture could be consent-based or contract-based — **owner/legal review required**. |
| Storage | `public.users`; profile images in Supabase Storage bucket `profile-pictures` at `{userId}/{timestamp}-{random}.{ext}` with a **public URL**. |
| Recipients / operators | Supabase (database and storage); Vercel/Render for delivery; anyone who obtains a public image URL. |
| Retention | Profile row: undefined. Picture: previous file deleted on replacement/removal; otherwise persists indefinitely. |
| Existing security | Auth required; ownership taken from JWT, not request body; MIME allow-list (jpeg/png/webp/gif); 5 MB limit; old object removed best-effort. |
| Outstanding risks | Public bucket means profile pictures are accessible by URL without authentication. No image moderation. Bio is free text and could contain special personal information. No audit trail of profile changes. |

### 2.3 Quiz scores and activity

| Item | Detail |
|---|---|
| Information collected | User ID, quiz ID/title, score (0–100), completion timestamp. |
| Where collected | Quiz submission → `POST /api/scores`; read through `/api/scores`, `/api/scores/me`, dashboard endpoints. |
| Purpose | Show progress, statistics, quiz recommendations and admin aggregate analytics. |
| Candidate lawful basis | Contract (s11(1)(b)) for the user-facing learning feature; legitimate interest (s11(1)(f)) for aggregate product analytics — **review required**. |
| Storage | `public.scores`; admin analytics derives recent activity in memory. |
| Recipients / operators | Supabase; Render; admins via `/api/analytics` (recent user names, quiz titles, scores). |
| Retention | **Not defined.** Scores persist indefinitely. |
| Existing security | Auth required; repository filters by `userId`; admin analytics is admin-only. |
| Outstanding risks | No retention limit; no user deletion path; admin analytics surfaces user names alongside scores (admin-only, but still personal information). |

### 2.4 Dinosaur favourites

| Item | Detail |
|---|---|
| Information collected | User ID, dinosaur ID, date added. |
| Where collected | `POST /api/favorites`; read through `/api/favorites` and dashboard. |
| Purpose | Provide a personal favourites list and dashboard statistics. |
| Candidate lawful basis | Contract (s11(1)(b)). |
| Storage | `public.favorites`. |
| Recipients / operators | Supabase; Render. |
| Retention | **Not defined.** |
| Existing security | Auth required; scoped by `userId`; unique per user/dinosaur; free-plan limit enforced in service logic. |
| Outstanding risks | No retention limit; no deletion path. |

### 2.5 Forum posts and replies

| Item | Detail |
|---|---|
| Information collected | User ID, display name, role, post/reply content (free text, Markdown), title, timestamps, view/reply counts, pinned/locked state, solution flag. |
| Where collected | `POST /api/forum/posts`, `POST /api/forum/posts/:id/replies`; read through public forum endpoints. |
| Purpose | Operate the community forum; attribute content to an author. |
| Candidate lawful basis | Contract/terms for authenticated posting (s11(1)(b)); publication of the post is a deliberate user action. Legitimate interest for moderation/security (s11(1)(f)) — **review required**, especially because content is publicly readable. |
| Storage | `public.forum_posts`, `public.forum_replies`, `public.forum_categories`. |
| Recipients / operators | Supabase; Render; **the public internet** — the API routes for reading posts, categories and recent posts are public, and responses include author `id`, `name` and `role`. |
| Retention | **Not defined.** Posts/replies persist indefinitely. |
| Existing security | Posting/reply requires auth; locked-post check; content trimmed; admin pin/lock (per schema comments). Read endpoints are public. |
| Outstanding risks | Public author IDs/names; free-text content may contain special personal information; no edit/delete UI for users; no moderation/retention policy; deletion behaviour for a user is not implemented. |

### 2.6 Subscription and PayPal payments

| Item | Detail |
|---|---|
| Information collected | User ID, plan (`free`/`premium`/`donor`), status, start/end dates, PayPal subscription/order IDs, order amount, order status, timestamps. |
| Where collected | `POST /api/paypal/create-order`, `POST /api/paypal/capture-order`; subscription endpoints; PayPal checkout. |
| Purpose | Grant and manage premium access; reconcile payments; prevent duplicate capture. |
| Candidate lawful basis | Contract (s11(1)(b)); legal obligation for financial/tax records (s11(1)(c)) — **the exact statutory retention obligation must be confirmed by the owner/accountant**. |
| Storage | `public.subscriptions`, `public.paypal_orders`; PayPal holds payment credentials and transaction data. DinoProject does **not** store card numbers. |
| Recipients / operators | PayPal (independent payment provider/operator); Supabase; Render. |
| Retention | **Not defined.** Orders and subscription rows persist indefinitely. Financial records may need to be retained after account closure — legal review required. |
| Existing security | Server-side plan/amount pricing; order claimed atomically before capture; amount/currency/status verified; auth required; capture failure logged with order ID and user ID. |
| Outstanding risks | PayPal IDs are personal/transaction identifiers; no retention schedule; no reconciliation/export process; donation flow also asks users to email a transaction ID manually, creating an email record outside the app. |

### 2.7 DinoBot AI assistant

| Item | Detail |
|---|---|
| Information collected | The user's chat message text; no user ID or email is sent by the provider. The backend keeps an in-memory response cache keyed by the normalised question for 30 minutes (max 100 entries). |
| Where collected | `POST /api/ai/chat` (authenticated, 30 requests / 15 min). |
| Purpose | Answer dinosaur questions; fall back to a local FAQ/dinosaur lookup when the external AI is unavailable. |
| Candidate lawful basis | Contract/legitimate interest for the feature — **review required**. If users may include special personal information in free text, additional safeguards are needed. |
| Storage | Not stored in the application database. Messages are transmitted to Hugging Face's router (`router.huggingface.co`). In-memory cache is process-local and ephemeral. Render/hosting logs may capture request metadata depending on configuration. |
| Recipients / operators | Hugging Face (AI model provider); Render. |
| Retention | No application retention. Hugging Face retention is governed by its terms and must be verified. In-memory cache expires after 30 minutes. |
| Existing security | Auth required; rate limited; system prompt instructs the model to ignore prompt-injection attempts; timeout; errors do not log the message text. |
| Outstanding risks | Free-text chat can contain any personal information; no user warning at the point of chat; no data-processing terms verified with Hugging Face; cross-border transfer; cached answers could theoretically be shown to another user if the normalised question is identical, but the cache key does not include user identity and the content is the assistant's answer, not the user's message. |

### 2.8 Technical, security and hosting data

| Item | Detail |
|---|---|
| Information collected | IP address, request method/path/status, user agent, timestamps; authentication error metadata; database connection errors; PayPal capture failure logs (order ID, user ID); Supabase auth error messages. |
| Where collected | Express/Morgan, application logger, hosting platforms. |
| Purpose | Operate, secure, debug and abuse-prevent the service. |
| Candidate lawful basis | Legitimate interest (s11(1)(f)) in security and service operation — **review required**. |
| Storage | Render logs; Vercel logs; Supabase logs/backups; local console output. Retention is provider-plan dependent and not configured in this repository. |
| Recipients / operators | Render, Vercel, Supabase. |
| Retention | **Not defined.** |
| Existing security | Helmet; CORS; rate limits; no request-body logging observed; error handler returns opaque 500s. |
| Outstanding risks | Morgan logs full URLs, which can include search queries; provider log retention and access controls are unverified; no log-redaction policy. |

### 2.9 Browser storage and cookies

| Item | Detail |
|---|---|
| Information collected | Supabase session (managed by the Supabase JS client), copied access token under `token`, admin token under `admin_token`, `cookie-consent` choice, theme/settings preferences, `recentlyViewed` dinosaur list. |
| Purpose | Keep users signed in; remember UI preferences; show recently viewed content. |
| Candidate lawful basis | Strictly necessary/contract for authentication; consent or legitimate interest for preferences — **review required**. |
| Storage | Browser `localStorage` (not server-side cookies observed). |
| Recipients | The user's browser; no third-party analytics SDK was found in the frontend. |
| Retention | Until the user clears browser storage or logs out (some preference keys persist). |
| Existing security | No HttpOnly protection because tokens are in `localStorage`; XSS could read them. |
| Outstanding risks | The cookie banner claims analytics/traffic analysis, but no analytics integration was found. The banner is a single accept/decline choice with no granularity and stores only a local flag. |

### 2.10 Admin access to personal information

| Item | Detail |
|---|---|
| Who | Users with `role = "admin"` in `public.users`, authenticated through Supabase and checked by `adminMiddleware`. |
| What they can access | `/api/users` (ID, name, role, creation date, subscription plan/status); `/api/analytics` (counts plus recent user names, quiz titles, scores); admin CRUD for dinosaurs/quizzes; role changes. The private admin app also displays the signed-in admin's own profile. |
| Storage/recipients | Same database; admin browser. |
| Existing security | Backend role check on every admin route; last-admin protection; self-demotion prevention; private admin repository; UI route guard is supplementary only. |
| Outstanding risks | Admin actions are not audited. Admins with Supabase dashboard access can see `auth.users` emails and all tables. Admin token is in `localStorage`. No break-glass or least-privilege process documented. |

---

## 3. Data-subject rights: current state

| Right | Current implementation | Gap |
|---|---|---|
| Access (POPIA s23) | Privacy page says users may request a copy by email. Profile, scores, favourites and forum content are visible in the app. | No structured export; no response timeline; no identity verification process; no request log. |
| Correction (s24) | Name and bio can be edited in the dashboard; profile picture can be replaced/removed. | Email/password changes are not exposed; forum content cannot be edited; no formal correction request workflow. |
| Deletion/destruction (s25) | None. | No account deletion, no deletion of scores/favourites/forum content/storage objects, no retention exceptions. |
| Objection (s21(1)(d)/s11(3)) | None. | No objection workflow; no marketing consent to withdraw. |
| Withdraw consent | Privacy page mentions it. | No consent record exists to withdraw. |
| Complaint | Privacy page gives a contact email only. | No Information Regulator complaint link/procedure; no internal complaint escalation. |
| Notification (s18) | Privacy page exists. | Not provided at the point of collection; mixes terms; some statements are inaccurate/overbroad. |

---

## 4. Identified risks and severity

Severity is a technical/compliance prioritisation, not a legal opinion.

| # | Risk | Severity | Evidence / impact |
|---|---|---|---|
| R1 | No in-context privacy notice or consent evidence at registration | **High** | `Login.tsx` registration form has no privacy text, mandatory/optional explanation or acknowledgement. No consent table exists. POPIA s18 notification and accountability are weakened. |
| R2 | No access/export, correction or deletion workflow; no request tracking | **High** | Only an email address is offered. Statutory timelines and audit evidence cannot be demonstrated. |
| R3 | Retention undefined; no account deletion; no verified cascade behaviour | **High** | `docs/database-notes.md` states live foreign keys have no `ON DELETE CASCADE`. Deleting a Supabase Auth user would not remove `public.users`, scores, favourites, forum content, subscriptions, PayPal orders or storage objects. |
| R4 | RLS cannot be verified from the repository | **High** | No SQL policies in the repo. Prisma connects directly to PostgreSQL; depending on the role, RLS may be bypassed. The public Supabase anon key is exposed to the browser (expected), so misconfigured RLS could expose tables. |
| R5 | Children's personal information | **High** | Education platform, no age gate or parental-consent flow. POPIA ss34–35 impose restrictions. Owner must decide product age policy. |
| R6 | Forum author names/user IDs are publicly readable | **Medium–High** | Forum read routes are public and select `{ id, name, role }`. Public content can be scraped and linked to accounts. |
| R7 | Profile pictures are in a public bucket | **Medium** | Anyone with the URL can view the image; no signed URLs or access control. |
| R8 | Privacy page contains inaccurate/overbroad statements | **Medium** | It claims analytics/traffic analysis that is not implemented, "all data encrypted at rest", and combines privacy with terms. This undermines transparency (s18). |
| R9 | Cross-border transfers not documented or assessed | **Medium–High** | Supabase, Vercel, Render, PayPal, Hugging Face, Google Fonts and image hosts may process data outside South Africa. POPIA s72 requires appropriate safeguards. |
| R10 | Tokens in `localStorage` | **Medium** | Supabase session and copied `token`/`admin_token` are readable by JavaScript; XSS could exfiltrate sessions. No frontend CSP/security headers are configured in this repo. |
| R11 | Admin actions not audited | **Medium** | Role changes and access to user lists/analytics are not logged in an application audit trail. |
| R12 | Logs may contain personal data; retention unverified | **Medium** | Morgan logs URLs (including search queries); PayPal failure logs include user/order IDs. Provider retention is not configured here. |
| R13 | AI free-text may contain special personal information; provider terms unverified | **Medium** | No warning at the chat UI; Hugging Face processing location/retention must be confirmed. |
| R14 | Hard-coded Supabase URL/anon key fallback in frontend | **Low–Medium** | `frontend/src/lib/supabase.ts` contains a fallback project URL and publishable key. Anon keys are public by design, but hard-coding is a hygiene/configuration risk. |
| R15 | Service-key fallback to anon key | **Low–Medium** | `config/env.ts` falls back to `SUPABASE_ANON_KEY` when `SUPABASE_SERVICE_KEY` is absent. Storage operations may silently use the wrong privilege level. |
| R16 | No email change/password reset UI | **Low** | Users cannot easily correct their email or recover accounts in-app; support burden and correction-right friction. |
| R17 | No data-processing/operator agreements evidenced in repo | **Medium** | POPIA s20–21 operator duties require written arrangements. Contracts with Supabase/Vercel/Render/PayPal/Hugging Face must be verified. |
| R18 | No breach-notification procedure | **Medium** | POPIA s22 requires notification to the Regulator and affected data subjects. No runbook exists. |
| R19 | Cookie banner claims analytics not present | **Low–Medium** | Transparency issue; users are asked to consent to processing that does not occur. |
| R20 | No age/identity verification for access requests | **Medium** | A request workflow must verify the requester before disclosing or deleting data. |

---

## 5. Third-party and cross-border processing assessment (Stage 9)

| Provider | Role | Information sent | Purpose | Likely processing location | POPIA characterisation / verification needed |
|---|---|---|---|---|---|
| Supabase | Operator (database, auth, storage) | Account identifiers, email, password hash, profile, scores, favourites, forum content, subscription rows, profile images | Core storage/auth/storage | Project region selected in Supabase (not recorded in repo) | Operator agreement/DPA, region, sub-processors, backups, RLS configuration. **Cross-border review under s72.** |
| Vercel | Operator (frontend hosting/CDN) | IP address, request metadata, static assets; browser-side code | Serve the React app | Global edge network / provider-selected regions | DPA, log retention, region, sub-processors. **s72 review.** |
| Render | Operator (backend hosting/logs) | API request metadata, IP address, application logs, database connections | Run the Express API | Provider-selected region | DPA, log retention/access, region. **s72 review.** |
| PayPal | Operator/independent payment provider | Email/account identifiers, order ID, amount, plan, payment status; PayPal collects card/bank data directly | Process donations/subscriptions | Global | PayPal DPA, PCI DSS status, retention, fraud/chargeback data. **s72 review.** DinoProject does not receive card numbers. |
| Hugging Face | Operator (AI inference) | User chat message text and system prompt; no DinoProject user ID observed | Generate DinoBot answers | Provider-selected infrastructure (likely outside South Africa) | DPA/terms, model/provider retention, whether messages are used for training, region. **s72 review.** |
| Google Fonts | Recipient/operator | IP address, user agent, font request | Load web fonts | Global | Self-host fonts or verify DPA/consent position. **s72 review.** |
| i.postimg.cc | Recipient | IP address, user agent, image request | Host logo/PayPal image | Global | Low data volume, but still a recipient. Consider self-hosting assets. |
| External dinosaur media hosts (YouTube, image/model URLs) | Recipient | IP address, user agent, referrer | Display dinosaur media | Global | Inventory actual URLs; some content may be embedded from third parties. |
| Information Regulator | Regulator | Complaint information supplied by the data subject | Exercise complaint rights | South Africa | Not an operator; complaint link required. |

**No third-party analytics SDK** (for example Google Analytics, Mixpanel or Sentry) was found in the frontend or backend. The existing privacy page's analytics claim is therefore not supported by the code.

**Cross-border conclusion:** The repository does not record provider regions or contractual safeguards. A s72 assessment is required before claiming lawful cross-border processing. The presence of a provider in a particular country is not, by itself, evidence of unlawfulness; the s72 conditions and contractual safeguards must be assessed.

---

## 6. Retention and deletion review (Stage 7)

### 6.1 Relationship map

```
auth.users (Supabase) 1──1 public.users
public.users 1──* scores
public.users 1──* favorites
public.users 1──1 subscriptions
public.users 1──* paypal_orders
public.users 1──* forum_posts
public.users 1──* forum_replies
public.users 1──* privacy_requests        (to be added)
public.users 1──* privacy_consents        (to be added)
forum_posts 1──* forum_replies
quizzes 1──* scores
dinosaurs 1──* favorites
```

### 6.2 Observed deletion behaviour

- `prisma/schema.prisma` declares `onDelete: Cascade` for several relations, **but `docs/database-notes.md` states the live foreign keys have no `ON DELETE CASCADE`**. The live database is the source of truth.
- The application has no account-deletion endpoint.
- Deleting a Supabase Auth user does not, by itself, delete `public.users` or any related application rows.
- Profile pictures are deleted on replacement/removal, but not on account deletion (there is no account deletion).
- Backups and provider logs are outside the application's control.
- Forum posts/replies are public content; deleting a user raises the question of whether to delete, anonymise or retain the content. That decision requires owner/legal review.

### 6.3 Recommended classification (for owner/legal approval, not implemented destructively)

| Data | Candidate treatment | Reason |
|---|---|---|
| Supabase `auth.users` | Delete or anonymise after verified request, subject to legal holds | Authentication identity. |
| `public.users` | Delete or anonymise (`name`, `bio`, `profile_pic`) | Profile identity. |
| Scores | Delete or anonymise user link | Learning activity; low retention value. |
| Favourites | Delete | Personal preference. |
| Forum posts/replies | **Do not auto-delete.** Decide: delete, anonymise author, or retain with notice | Public content may be relied on by others; moderation/legal considerations. |
| Subscriptions / PayPal orders | **Retain** for financial/tax/chargeback obligations; restrict access | Legal obligation and dispute resolution. Exact period to be confirmed. |
| Privacy requests / consent records | **Retain** as accountability evidence; restrict access | Demonstrate compliance. |
| Profile images | Delete from storage | Personal data no longer needed. |
| Logs/backups | Provider retention; do not attempt to edit backups | Follow provider capabilities and document limits. |

**No destructive database operation was implemented in this update.** The deletion-request workflow records and tracks requests; it does not automatically erase records.

---

## 7. Security review (Stage 8)

| Area | Finding |
|---|---|
| Supabase RLS | Not present in the repository; cannot be verified. Must be checked in the Supabase dashboard. The frontend does not query tables directly (only Auth), which reduces exposure, but the anon key is public. |
| Database access | Prisma uses `DATABASE_URL`; if this is a privileged direct connection, RLS is bypassed by design. Backend authorization is therefore the effective control. |
| Backend authorization | Every non-public route uses `authMiddleware`; admin routes add `adminMiddleware`. Ownership is generally taken from `req.user.id`, not request parameters. Route-contract tests enforce auth levels. |
| Storage permissions | `profile-pictures` is used as a **public** bucket. The service-role key is used server-side only. Public URLs are permanent until the object is removed. |
| Admin privileges | Role check is server-side; last-admin and self-demotion protections exist. No admin audit log. Supabase dashboard access is outside application controls. |
| Logs | No request bodies logged. URLs and some identifiers are logged. Provider retention/access is unverified. |
| API responses | User-scoped endpoints filter by JWT user ID. Forum read endpoints publicly return author IDs/names. Admin responses include user names and activity. |
| Sessions | Supabase JWT; access tokens in `localStorage`; logout clears local state but stateless JWTs remain valid until expiry. No server-side revocation. |
| Secrets | `.env` is ignored/not read. `.env.example` uses placeholders. Frontend contains a hard-coded publishable Supabase URL/key fallback. No service-role key found in frontend/admin code. |
| Third parties | See section 5. Contracts and regions unverified. |
| Transport | HTTPS expected in production; Helmet sets security headers on API responses. Frontend hosting headers are not defined in this repository. |
| Input validation | Zod schemas on most routes; profile upload MIME/size checks; AI message length? (check `Ai.schemas.ts`). |

---

## 8. What is already good (preserve)

- Passwords are handled by Supabase and never stored by DinoProject.
- Payment card details are handled by PayPal and never stored by DinoProject.
- User-scoped repositories consistently filter by `userId`.
- Admin routes are protected server-side, not just by the admin UI.
- The route-contract test suite makes auth regressions visible.
- The app uses parameterised Prisma queries, reducing SQL-injection risk.
- Error responses are intentionally generic for unexpected failures.
- Helmet, CORS allow-listing and rate limiting are present.

---

## 9. Owner/legal decisions required before production

1. Confirm the legal entity, registered address, Information Officer and dedicated privacy contact.
2. Confirm lawful bases for each processing activity, especially forum publication, AI chat, analytics and children's data.
3. Confirm retention periods and financial-record obligations with an accountant/lawyer.
4. Decide the children's-data policy (age gate, parental consent, or age-appropriate design).
5. Verify Supabase RLS policies and the database role used by `DATABASE_URL`.
6. Verify provider DPAs, processing regions and sub-processors; complete a s72 cross-border assessment.
7. Approve the deletion/anonymisation policy for forum content and financial records.
8. Approve the privacy-request identity-verification and response procedure.
9. Establish a breach-notification runbook (POPIA s22).
10. Confirm whether any marketing emails will be sent; if not, the optional consent can remain dormant but must still be explained honestly.
