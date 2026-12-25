# DecisionTrace

**Every decision has a story. Never lose it.**

DecisionTrace is an AI-powered Decision Intelligence and Accountability Platform that turns raw meeting transcripts into structured, evidence-backed decision records — capturing what was agreed upon, why it was made, who is responsible, and what needs to happen next.

---

## Project Status

- **Phase 1:** Project Foundation — Complete
- **Phase 2:** UI/UX Development — Complete
- **Phase 3:** AI Meeting Analyzer — Complete (backend + frontend wired and verified against Gemini; browser UI interactive check pending server restart)
- **Phase 4:** Supabase/Auth implementation added; live project configuration and integration tests remain pending
- **Phase 5:** Not started
- **Serverpod Cloud migration:** Local React-hosting proof complete; Cloud project creation is blocked on the console creation flow. See [`DEPLOYMENT_GUIDE.md`](DEPLOYMENT_GUIDE.md) for status.

## Serverpod Cloud Migration (in progress)

The existing React/Vite frontend remains at the repository root. A Serverpod 4.2 server/client workspace is scaffolded under `decisiontrace/`; no Flutter frontend was added. The Serverpod web server serves the Vite build with SPA route fallback and currently exposes only a prototype `GET /api/health` route. The existing Express/Supabase app remains the functional backend until its APIs and data/auth strategy are migrated.

Build the React assets into the Serverpod server package:

```bash
npm run build:serverpod
```

For a local Serverpod smoke test:

```bash
cd decisiontrace/decisiontrace_server
serverpod runner start
# Open http://localhost:8082; test /api/health and a client-side route.
serverpod runner stop
```

This local check does not verify Serverpod Cloud packaging or a live deployment. Do not remove the Express/Supabase path or migrate existing accounts/data until the Supabase project has been privately inspected and backed up.

See [`docs/SERVERPOD_DEPLOYMENT.md`](docs/SERVERPOD_DEPLOYMENT.md) for Cloud ports, asset packaging, secrets, and the gated launch steps.

---

## Environment Configuration

Copy the safe examples and configure each side separately:

```env
# Root .env — Vite frontend (public anon key only)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
VITE_API_URL=

# server/.env — Express backend (never expose the service-role key)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-server-only-service-role-key
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=5001
CLIENT_URL=http://localhost:5173
```

- Copy `.env.example` to `.env` and `server/.env.example` to `server/.env`. Both files are ignored by Git; do not commit real values.
- `VITE_SUPABASE_ANON_KEY` is a public browser key protected by Supabase RLS. The Supabase **service-role key is server-only** and must never use a `VITE_` name or appear in frontend code.
- `VITE_API_URL` may be left blank for local Vite proxying. Set it to the deployed Express API origin for a separately hosted frontend.
- `GEMINI_API_KEY` is read **only** on the Express backend and is never sent to the browser or logged.
- `PORT=5001` avoids macOS AirPlay Receiver, which commonly occupies port `5000`.
- `GEMINI_MODEL=gemini-3.5-flash-lite` is used because Google returned HTTP `404` deprecating `gemini-2.5-flash` for new keys.

## Supabase Setup

1. Create a Supabase project and set the variables in `.env` and `server/.env` as above. Keep the frontend anon key and server service-role key in their respective files.
2. In the Supabase SQL Editor, run [`supabase/migrations/202612240001_phase4_core.sql`](supabase/migrations/202612240001_phase4_core.sql) once. It creates profiles, meetings, decisions, tasks, decision history/import tables, indexes, triggers, constraints, and owner-only RLS policies.
3. In **Authentication → URL Configuration**, set the local Site URL to `http://localhost:5173` and add it to the allowed redirect URLs. Configure the email provider and decide whether email confirmation is required.
4. Restart the Express server and Vite after setting environment values.
5. Sign up through the app and confirm the email if confirmation is enabled. The auth trigger creates the profile. A signed-in session is required for analysis and workspace API calls.

The browser uses Supabase Auth and its anon key. Protected data operations go through Express: the server validates the Supabase bearer token, derives the user ID from the verified auth user, and scopes every service-role query to that ID. The service-role key bypasses RLS, so it remains on the server; direct authenticated table access is still constrained by RLS. The SQL save/import functions are executable only by `service_role`.

The migration adds `decision_events` for durable timeline/history and `workspace_imports` for import idempotency, plus source attribution, supporting quotes, participants, owner, confidence, versions, and idempotency fields needed by existing UI workflows. Deleting a meeting removes its decisions; linked tasks remain with their meeting/decision links cleared.

### Existing browser records

Existing data under `dt_workspace_v1` is not deleted or automatically uploaded. After signing in, open **Settings → Legacy browser data**. Download a JSON backup first, then explicitly import. Sample records are skipped; imported records are linked by their existing local IDs, and retries do not duplicate them. The original browser copy remains in local storage. Invalid relationships or non-verbatim evidence quotes are rejected instead of silently rewritten.

## Protected API

Successful data endpoints return `{ "data": ... }`; errors return a non-sensitive `{ "error": "..." }`. Protected endpoints require `Authorization: Bearer <Supabase access token>`. The server never trusts a caller-supplied `user_id`.

- `GET /api/health` — process health and a boolean configuration indicator (not a live database connectivity test).
- `GET /api/workspace` — profile, meetings, decisions, tasks, and timeline in one authenticated load.
- `GET/PATCH /api/profile` — profile and workspace-name changes.
- `GET/POST /api/meetings`, `GET /api/meetings/:id`, `PUT/DELETE /api/meetings/:id` — meeting CRUD.
- `POST /api/meetings/reviewed` — atomically saves a human-reviewed analysis, decisions, and tasks with an idempotency key. Every non-empty source quote is rechecked against the saved transcript.
- `GET /api/decisions`, `GET /api/decisions/:id`, `PATCH /api/decisions/:id` — list/read and status updates with timeline/version history.
- `GET/POST /api/tasks`, `PATCH/DELETE /api/tasks/:id` — task CRUD.
- `GET /api/timeline` — decision lifecycle events.
- `POST /api/import/legacy-workspace` — bounded, idempotent import of non-sample local records.
- `POST /api/analyze-meeting` — authenticated Gemini analysis; limited to 10 requests per authenticated user per 15 minutes per API process. This in-memory limit is not shared across multiple server instances.

The meeting-analysis request and response shape remain compatible with the existing Gemini analyzer. The API now requires a signed-in user before using Gemini; saving remains a separate explicit review action.

---

## Running Locally

Start the Express backend (Terminal 1):

```bash
npm run server
```

Start the Vite frontend (Terminal 2):

```bash
npm run dev
```

Open **`http://localhost:5173`** in your browser. (To jump directly to the New Meeting analyzer after entering the workspace, open **`http://localhost:5173/app/meetings?new=1`**.)

### Other Commands

```bash
npm test             # Focused API validation/rate-limit tests
npm run test:gemini   # Backend-only Gemini API connectivity check
npm run build         # Production frontend build
```

---

## API Reference

### `GET /api/health`

Health check returning:

```json
{ "status": "ok" }
```

### `POST /api/analyze-meeting`

Analyzes a raw meeting transcript using the official `@google/genai` SDK with structured JSON output and exact substring quotation verification.

**Request Body:**

```json
{
  "meeting_title": "Product Planning Meeting",
  "meeting_date": "2026-12-24",
  "transcript": "Full meeting transcript goes here..."
}
```

**Validation Rules:**
- `meeting_title`: required non-empty string (max 200 chars) → `400`
- `meeting_date`: required valid calendar date in `YYYY-MM-DD` format (rejects invalid dates like `2026-02-30`) → `400`
- `transcript`: required non-empty, non-whitespace string → `400`
- Transcript size limit: `100,000` characters → `413`
- Missing API key → `503`; rate limit → `429`; invalid model JSON/auth failure → `502`

**Response Body (`200 OK`):**

```json
{
  "meeting_summary": "The team agreed to prioritize the website redesign.",
  "decisions": [
    {
      "title": "Prioritize Website Redesign for Q1",
      "status": "Active",
      "reasoning": "The current website experience needs improvement and signups dropped last month.",
      "rejected_alternative": "Mobile app rewrite",
      "source_quote": "Arjun: Agreed, that is finalized. Ritika, can you own the website redesign plan and prepare it by 2027-01-05?",
      "owner": "Ritika",
      "deadline": "2027-01-05",
      "action_items": [
        {
          "task": "Prepare the website redesign plan",
          "owner": "Ritika",
          "due_date": "2027-01-05",
          "status": "Pending"
        }
      ]
    }
  ]
}
```

### Accuracy & Evidence Rules
- Only finalized or genuinely agreed-upon decisions are extracted.
- Discussions/brainstorming return `"decisions": []`.
- Every `source_quote` is verified as an **exact substring** of the original transcript (`transcript.includes(...)`); non-matching quotes are sanitized to `null`.
- Invalid or missing `reasoning`, `rejected_alternative`, `owner`, `deadline`, and `due_date` values are returned as `null`.

---

## Testing Summary

Verified on `2026-12-24`:
- `npm run test:gemini` — connected (`gemini-3.5-flash-lite`, `OK` reply).
- Unit tests — ISO date validation, exact `source_quote` substring verification, malformed/empty Gemini JSON handling (`502`), and `null` sanitization.
- Live HTTP tests — `/api/health`, `400` validation errors, `413` oversized payload, `503` missing key handling, real Gemini analysis with exact substring check, and empty-decisions brainstorm test (`decisions: []`).
- Secret-leak scan — `0` occurrences of `GEMINI_API_KEY` or its value in `src/` and `dist/`.
- `npm run build` — passed cleanly.

---

## Phase 4 Verification and Limitations

- `npm test` — 7 focused backend tests passed for date/UUID/text validation, reviewed-meeting and legacy-import validation, and per-user analysis throttling.
- `npm run build` — passed; vendor chunks are split for Supabase and motion code.
- `node --check` — passed for the API, authentication middleware, rate limiter, Supabase client, and validators.
- Live Supabase connection, signup/login, session persistence, database CRUD, RLS isolation between two accounts, migration execution, browser theme/mobile checks, and authenticated Gemini save workflow were **BLOCKED** in the implementation environment because no Supabase project variables were configured and no local Supabase CLI/PostgreSQL was available. Do not treat Phase 4 as live-verified until those checks pass.
- The in-memory AI request cap is per server process; use an API gateway/shared rate limiter for multi-instance deployments.
- Password recovery is not configured in the app. Database retention/deletion policy and production email settings still need project-specific review.
- Phase 5 has not started.
# DecisionTrace
