# DecisionTrace Serverpod Migration Audit

**Audit date:** 2026-12-24
**Phase:** Phase 1 audit baseline; updated after the Phase 2 local hosting proof
**Scope:** Existing React/Vite frontend, Express/Gemini backend, Supabase Auth/database integration, migration and environment setup, tests/build scripts, and official Serverpod Cloud documentation.
**Changes made:** The Phase 1 audit and progress entry were followed by a Serverpod 4.2 server/client scaffold, a Vite-to-Serverpod build target, SPA/health routes, and safe environment-example placeholders. No user data or secret values were copied into this report.

## Executive Summary

DecisionTrace is an existing React 18/Vite application with a Tailwind UI. Its current functional backend is Express 5, which calls Gemini for meeting analysis and uses Supabase Auth plus Supabase Postgres for account and workspace data. The repository has a Supabase migration and backend validation tests. A Serverpod 4.2 server/client workspace now exists under `decisiontrace/`; the functional APIs and user data remain on the existing path.

The local React hosting proof now uses `SpaRoute` for static assets and React Router fallback, with a same-origin JSON `GET /api/health` route. Local requests to the web root, a client-side route, the health route, and emitted JS/CSS assets all returned HTTP 200. This does not yet verify Serverpod Cloud packaging, Cloud routing, or the complete API contract.

The existing Express API cannot itself be deployed as a Serverpod server. Its backend routes and data operations must be ported to Dart/Serverpod. Serverpod's generated client is Dart and its standard endpoint protocol is not a REST API; because the current UI uses browser `fetch`, the least disruptive approach is a JSON HTTP route layer in Serverpod that preserves the current frontend contract and calls shared Serverpod-side services. The requested `decisiontrace_server` and `decisiontrace_client` packages can be added without replacing the React source.

The Serverpod toolchain is installed (Flutter 3.47.7, Dart 3.13.5, Serverpod CLI 4.2.0). The current environment still lacks usable Supabase project configuration: the Supabase URL and service-role key are absent from `server/.env`, and the frontend Supabase variables are not configured. Consequently, the live Supabase schema, users, and records cannot be inspected or migrated here. The SQL migration is present but has not been applied.

**Recommendation:** Continue in gated phases. The server/client scaffold and local React-hosting proof are complete. Next inspect/backup the actual Supabase project and decide account continuity before porting data or replacing auth. Do not remove the current Supabase code or data path until an export, backup, and target migration have been tested.

## Current Repository Structure

The inventory below omits generated dependencies/build output and lists the project files relevant to this audit.

```text
.
├── .env.example
├── .gitignore
├── DEVELOPMENT_LOG.md
├── README.md
├── docs/
│   ├── DEVELOPMENT_LOG.md
│   ├── PROJECT_AUDIT.md
│   └── SERVERPOD_MIGRATION_AUDIT.md
├── index.html
├── package.json
├── package-lock.json
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
├── server/
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   ├── index.js
│   ├── testGemini.js
│   ├── middleware/
│   │   ├── requireAuth.js
│   │   └── userRateLimit.js
│   ├── services/
│   │   ├── apiValidation.js
│   │   ├── geminiAnalyzer.js
│   │   └── supabaseAdmin.js
│   └── tests/
│       └── apiValidation.test.js
├── src/
│   ├── App.jsx
│   ├── main.jsx
│   ├── index.css
│   ├── components/
│   │   ├── auth/AuthLayout.jsx
│   │   ├── landing/
│   │   │   ├── FeatureShowcase.jsx
│   │   │   └── HeroProductPreview.jsx
│   │   ├── layout/
│   │   │   ├── AppLayout.jsx
│   │   │   ├── Navbar.jsx
│   │   │   └── Sidebar.jsx
│   │   └── ui/
│   │       ├── Button.jsx
│   │       ├── EmptyState.jsx
│   │       ├── EvidenceViewer.jsx
│   │       ├── Logo.jsx
│   │       ├── SearchBar.jsx
│   │       ├── Skeleton.jsx
│   │       ├── StatusBadge.jsx
│   │       └── ThemeToggle.jsx
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   ├── ThemeContext.jsx
│   │   ├── ToastContext.jsx
│   │   └── WorkspaceContext.jsx
│   ├── data/sampleData.js
│   ├── lib/
│   │   ├── api.js
│   │   └── supabase.js
│   ├── pages/
│   │   ├── ActionTrackerPage.jsx
│   │   ├── DashboardOverview.jsx
│   │   ├── DecisionDetailPage.jsx
│   │   ├── DecisionLibraryPage.jsx
│   │   ├── LandingPage.jsx
│   │   ├── LoginPage.jsx
│   │   ├── MeetingsPage.jsx
│   │   ├── SettingsPage.jsx
│   │   ├── SignupPage.jsx
│   │   ├── TimelinePage.jsx
│   │   └── WhyWeDecidedPage.jsx
│   └── utils/
│       ├── evidenceQuery.js
│       ├── formatters.js
│       └── transcriptAnalyzer.js
├── decisiontrace/
│   ├── pubspec.yaml
│   ├── decisiontrace_server/
│   │   ├── config/
│   │   ├── lib/server.dart
│   │   ├── lib/src/web/health_route.dart
│   │   └── web/app/                 # Vite output from npm run build:serverpod
│   └── decisiontrace_client/
└── supabase/
    └── migrations/
        └── 202612240001_phase4_core.sql
```

**Not yet present:** migrated Dart data models/endpoints, Serverpod database migrations for DecisionTrace records, production auth adapter, and migrated API/domain tests. The generated scaffold includes its example greeting endpoint and integration test; the local web route proof is not the application API migration.

## Existing Stack and Configuration

### Package manifests

- Root `package.json`: React 18, React Router 7, Vite 6, Tailwind 3.4, Framer Motion, Lucide, Supabase JS; scripts include `dev`, `build`, `preview`, `server`, `test`, and `test:gemini`.
- `server/package.json`: Express 5, `@google/genai`, Supabase JS, `cors`, and `dotenv`; scripts include `start`, `test`, and `test:gemini`.
- `decisiontrace/pubspec.yaml`, `decisiontrace/decisiontrace_server/pubspec.yaml`, and `decisiontrace/decisiontrace_client/pubspec.yaml`: Serverpod 4.2 workspace packages. The Serverpod server currently depends on Serverpod and Cloud Storage; no DecisionTrace data model packages have been added.
- Root `package.json` now includes `build:serverpod`, which writes the Vite production output to the server's `web/app` directory.

### Environment variables (names only)

Current code references:

- Frontend: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, optional `VITE_API_URL`.
- Express: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `PORT`, `CLIENT_URL`.
- Current check: root `.env` and `.env.local` are absent. `server/.env` exists, but the required Supabase URL and service-role variables are missing. A Gemini key variable is present; its value was not recorded or tested during this audit.
- The environment example files were replaced with inert placeholders; their former validity cannot be established. If any prior value was genuine and shared or committed, rotate it. This report intentionally omits all values.

For Serverpod Cloud's managed PostgreSQL, official documentation says Cloud injects database connection settings, including `SERVERPOD_DATABASE_HOST`, `SERVERPOD_DATABASE_PORT`, `SERVERPOD_DATABASE_NAME`, `SERVERPOD_DATABASE_USER`, `SERVERPOD_DATABASE_REQUIRE_SSL`, and `SERVERPOD_PASSWORD_database`. Gemini should be configured as a Serverpod Cloud secret, not committed to source or printed in logs.

## Current Architecture and Implemented Features

1. `src/main.jsx` mounts the React app and contexts; `src/App.jsx` defines public and protected routes.
2. `AuthContext` uses Supabase Auth for signup, password login, logout, session restoration, and auth-state changes. A separate sample workspace remains available for demos.
3. `WorkspaceContext` loads and mutates meetings, decisions, tasks, profile, and timeline through the Express API for authenticated users. Existing browser records are read for explicit backup/import; theme and UI preferences remain local.
4. `MeetingsPage` sends title/date/transcript to the backend for AI analysis. Analysis results are reviewed before a separate save request. The server verifies source quotes against the submitted transcript.
5. Express middleware verifies Supabase bearer tokens and derives the user identity server-side. Queries are scoped to that user. Gemini analysis has input validation and a per-process, per-user request limiter.
6. Settings offers profile/workspace updates and explicit legacy browser-data backup/import. The import path validates records, skips sample rows, checks quotes, and uses an import identifier to avoid replaying the same import.
7. The Supabase migration declares `profiles`, `meetings`, `decisions`, `tasks`, `decision_events`, and `workspace_imports`, plus status checks, relationships, indexes, triggers, RLS, and reviewed-save/import functions. It is source-only evidence: it has not been run against a database.
8. The UI includes landing, login/signup, dashboard, meeting analysis/details, decision library/details, action tracker, Why We Decided, timeline, and settings pages.

## Express APIs to Migrate

All current API routes are in `server/index.js`. The frontend uses `apiRequest()` in `src/lib/api.js` for protected data APIs and direct `fetch()` in `MeetingsPage.jsx` for analysis.

| Existing route | Current purpose | Serverpod migration requirement |
|---|---|---|
| `GET /api/health` | Process/config health indicator | A minimal Serverpod JSON health route exists locally; migrate the meaningful readiness checks without claiming database connectivity unless it is actually checked. |
| `GET/PATCH /api/profile` | Read/update current user's profile | Authenticated profile service and owner-scoped query. |
| `GET /api/workspace` | Load profile, meetings, decisions, tasks, timeline | Aggregate endpoint/route preserving the current frontend response shape. |
| `GET /api/meetings`, `GET /api/meetings/:id` | List/detail with linked decisions/tasks | Meeting queries and owner checks. |
| `POST /api/meetings`, `PUT/DELETE /api/meetings/:id` | Meeting CRUD | Validated CRUD with stable request idempotency and defined cascade behavior. |
| `POST /api/meetings/reviewed` | Transactionally save reviewed meeting, decisions, tasks, and history | Transactional Serverpod/PostgreSQL operation; preserve evidence verification and retry semantics. |
| `GET /api/decisions`, `GET /api/decisions/:id`, `PATCH /api/decisions/:id` | Decision list/detail/status updates | Decision service and lifecycle/version events. Creation currently occurs through reviewed-meeting save; there is no separate decision-create route. |
| `GET/POST /api/tasks`, `PATCH/DELETE /api/tasks/:id` | Task CRUD | Validate status/date and ensure linked meeting/decision belongs to the authenticated user. |
| `GET /api/timeline` | Decision lifecycle events | Persist and return user-owned events. |
| `POST /api/import/legacy-workspace` | Idempotent import of non-sample browser records | Preserve validation, quote checks, mapping, user ownership, and source data. |
| `POST /api/analyze-meeting` | Gemini analysis | Authenticated Serverpod route/service; preserve validation, response shape, exact quote checks, safe errors, and rate/cost controls. |

The migration must preserve response JSON expected by the existing React pages or update the client and tests in the same change.

## Database and Data-Migration Requirements

### Current Supabase data model

The migration describes:

- `profiles` tied to Supabase Auth users.
- `meetings` owned by a user.
- `decisions` linked to both their meeting and owner.
- `tasks` optionally linked to a decision and/or meeting.
- `decision_events` for timeline/version history.
- `workspace_imports` for import idempotency.

It also encodes status constraints, timestamps, indexes, user-scoped foreign-key relationships, and functions for reviewed saves and legacy imports.

### Serverpod target

- Represent the domain in Serverpod model YAML files, with generated Dart models and Serverpod-managed schema migrations. Cloud documentation says pending Serverpod migrations run during deployment.
- Use the Cloud-managed PostgreSQL database, if enabled. Current docs describe PostgreSQL 17 with TLS required and connection settings supplied by Cloud.
- Recreate data integrity rules and authorization in Serverpod. Supabase RLS does not automatically transfer to Serverpod's database. Every authenticated operation must derive the account from the verified Serverpod session and scope reads/writes; test cross-user access explicitly.
- Preserve `decision_events`, source quotes, decision versions, task links, and import IDs. Do not drop the Supabase source or existing browser records until backup and import checks pass.
- The current environment cannot establish whether a live Supabase project contains real users or records. No SQL export or data migration has been performed.

## Authentication Requirements and Decision

Current authentication depends on Supabase Auth sessions. The Express service verifies bearer tokens with Supabase Auth and uses the verified user ID for data access.

Serverpod 4.2's official authentication guide describes built-in email sign-in, user/session support, and endpoint login requirements. It is designed around the generated Serverpod client. The React app does not use a Dart client, so the migration must provide a browser-compatible auth flow and secure JSON route adapter, or consciously retain Supabase Auth as an external identity provider. This decision must be made before replacing authentication.

Important account migration limitation: Supabase-managed password hashes are not available to this codebase and should not be copied or treated as portable. If moving users to Serverpod Auth, plan a verified email re-enrollment/password-reset flow and map old user-owned data to the new account identifiers. The Supabase project is not configured here, so its live user inventory and data cannot be inspected.

## Gemini and Other External Integrations

- Gemini is the only external AI provider in the inspected source. `server/services/geminiAnalyzer.js` uses `@google/genai`, a structured output schema, transcript/date validation, and exact-substring source-quote verification.
- Keep Gemini calls server-side. Use a Cloud-managed secret name such as `GEMINI_API_KEY` and configure it with the Cloud secret/password mechanism. Redact secrets from logs and responses.
- Preserve the current maximum transcript size, date/title validation, JSON output validation, exact quote evidence, and reviewed-save separation.
- The current request limiter is in-memory and per server process. A production Cloud deployment needs an explicit rate/cost strategy suitable for restarts and multiple instances.
- Supabase Auth/Postgres are current external services. Whether either remains after migration is an explicit architecture decision, not an assumed feature removal.

## Serverpod Cloud and React Hosting Feasibility

**The React frontend can be kept without using another hosting provider.** Official Serverpod 4.2 documentation provides:

- `SpaRoute` to serve an SPA from a directory and fall back to `index.html`; the guide explicitly says this supports client-side routers such as React Router.
- `StaticRoute` and custom `Route` implementations for static files and REST/JSON HTTP routes.
- Serverpod Cloud deployment packaging that can include non-Dart files. The Cloud URL exposes a Web address as well as a separate API address.

Proposed same-Cloud architecture:

```text
decisiontrace/
├── src/                         # Existing React source
├── decisiontrace_server/        # New Dart Serverpod server + models/services/routes
│   └── web/app/                 # Vite production output, included in Cloud package
└── decisiontrace_client/        # Generated Serverpod Dart client
```

The Serverpod web server would serve the React build with `SpaRoute` at `/`, and expose compatibility JSON routes under `/api/` using Serverpod web routes. Browser requests could remain same-origin if that route is mounted on the Web host, avoiding a separate static host. The generated `decisiontrace_client` is a Dart client and is not directly consumable by React; it can still be generated for the required project structure and Serverpod-side tests, while React uses the JSON route contract.

This is now demonstrated locally: the Vite output is served by Serverpod, the deep React route falls back to `index.html`, and `/api/health` returns JSON on the local web host. Cloud upload inclusion, Cloud Web/API routing, and CORS behavior remain unverified. If Cloud routes API traffic on a separate host, configure and test the permitted Serverpod Cloud origin; do not send the frontend to an outside host.

## Tests and Build Evidence

Executed during this Phase 1 audit:

- `npm test` — **PASS**, 7 tests passed. These cover request validation, legacy payload validation/sample shape, and the per-user analysis limiter; they do not exercise Supabase or API persistence.
- `npm run build` — **PASS**, Vite production build completed. This verifies the current React app only, not a Serverpod build or Cloud deployment.
- `npm run build:serverpod` — **PASS**, Vite assets were written to the Serverpod web directory.
- `dart analyze` — **PASS**, no issues found in the Serverpod server package.
- `dart test` — **PASS**, generated Serverpod integration tests passed.
- Local HTTP smoke check — **PASS** for `/api/health`, `/`, `/decisions/demo-id`, and all generated JS/CSS assets on port 8082.
- No local `psql` or Supabase CLI is available.
- No live Supabase connection, RLS isolation test, real Auth test, or current authenticated Gemini-to-save test was possible.
- Existing project docs record an earlier Gemini analysis test before the Phase 4 auth protection. That is historical evidence only and does not verify the current authenticated flow.

## Blockers and Risks

1. **Backend/API migration incomplete:** The scaffold currently exposes only a prototype health route. The Express APIs, models, auth, persistence, import, and Gemini flow still need migration.
2. **Existing backend is Express:** Serverpod Cloud deploys Serverpod projects, not this Node/Express server. Every API and security check listed above must be ported and tested.
3. **Supabase configuration/data unknown:** Required Supabase variables are absent; no live data/user export or identity-mapping design can be completed yet.
4. **Environment examples sanitized:** Credential-shaped values have been replaced with inert placeholders. Their former validity cannot be established; rotate any genuine key that was previously shared or committed.
5. **Cloud bridge unverified:** The local `SpaRoute`, health route, and Vite build target work, but Cloud package inclusion and Cloud host routing have not been tested.
6. **Authentication migration decision outstanding:** Choose Serverpod Auth or consciously retain Supabase Auth. Account continuity requires a deliberate migration/reset strategy.
7. **No Serverpod Cloud project/deployment:** No account session, project ID, Cloud secret configuration, database choice, or live URL exists in this workspace. The owner must sign in and approve project creation/plan/permissions.
8. **Participant guide unavailable:** No participant-guide text or file was attached in the visible conversation/workspace inventory. Any event-specific deployment rules beyond the supplied requirement must be provided or confirmed before deployment.
9. **Existing development notes are historical:** Root and `docs/` contain separate logs; the new Phase 1 note is added to the root `DEVELOPMENT_LOG.md` to match the requested project document. README and deployment guide updates are deferred until the implementation/deployment phase.

## Proposed Gated Deployment Plan

1. **Completed — toolchain and local SPA proof:** Flutter, Dart, and Serverpod CLI are installed; the server/client scaffold serves the React build and a local health JSON route.
2. **Inspect source data:** Configure Supabase privately or provide a sanitized export. Verify the live schema/user/data inventory and a restorable backup before choosing how accounts/data move.
3. **Decide authentication/data ownership:** Confirm whether to retain Supabase Auth or re-enroll users with another auth provider. Map old account IDs and preserve legacy browser import.
4. **Port the API by domain:** Models and migration first, then profile/workspace, meetings/reviewed-save, decisions/tasks/timeline, import, and Gemini. Keep validation, owner checks, transaction boundaries, quote verification, error shapes, and retry keys.
5. **Test locally before Cloud:** Generate code, run Serverpod tests against its test database, build React into the server's web directory, test auth and cross-user isolation, and run Gemini through a configured non-production secret.
6. **Deploy only to Serverpod Cloud:** Owner signs in, creates/approves the project and managed database, configures Cloud secrets, then approves the first launch/deployment. Use Cloud-generated Web/API URLs only.
7. **Verify the live submission:** Check SPA routes, same-origin API/CORS, signup/login/session restore, CRUD, data isolation, Gemini analysis/save, import, logs, and the actual `https://<project-id>.serverpod.space` Web URL. Do not claim a live URL until this succeeds.

## Official References

- [Serverpod 4.2.0 package and current stable version](https://pub.dev/packages/serverpod)
- [Serverpod installation and toolchain requirements](https://docs.serverpod.dev/installation)
- [Serverpod framework overview and endpoints](https://docs.serverpod.dev/framework)
- [Serverpod custom HTTP routes and REST APIs](https://docs.serverpod.dev/concepts/web-server/routing)
- [Serverpod SPA hosting (including React Router)](https://docs.serverpod.dev/concepts/web-server/single-page-apps)
- [Serverpod static file serving](https://docs.serverpod.dev/concepts/web-server/static-files)
- [Serverpod Cloud deployment](https://docs.serverpod.dev/deployments/deploy-to-serverpod-cloud)
- [Serverpod Cloud deployment package contents](https://docs.serverpod.dev/cloud/concepts/deployments)
- [Shipping non-Dart files with a Cloud server](https://docs.serverpod.dev/cloud/guides/ship-non-dart-files)
- [Serverpod Cloud managed PostgreSQL](https://docs.serverpod.dev/cloud/concepts/database)
- [Serverpod authentication guide](https://docs.serverpod.dev/concepts/authentication/get-started)
- [Organizer quickstart link](http://serverpod.dev/to/indiadataclub-quickstart)
- [Organizer Cloud console link](http://serverpod.dev/to/indiadataclub-console)

**Phase 1 outcome:** Audit complete. No Serverpod implementation, data migration, Cloud sign-in, or deployment was started. Proceed only after the owner reviews the authentication/data decision and approves toolchain setup.
