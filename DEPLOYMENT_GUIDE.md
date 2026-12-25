# DecisionTrace — Serverpod Cloud Deployment Guide

## Current status

**Not deployed. No live URL exists.** The authenticated Cloud account currently has no projects. The last `scloud launch` did not create one, and no deployment was attempted.

The local app is a React/Vite SPA served by Serverpod's Web server. Serverpod exposes `GET /api/health`. Its other API routes, authentication, Supabase database operations, legacy import, and Gemini analysis have not been migrated from Express.

## What the 300-second timeout means

The installed Serverpod Cloud CLI is version 1.7.0. Its `launch` implementation starts a local callback listener and opens the Cloud project-creation page with a return URL. It waits up to five minutes for that page to redirect to the local listener with a `projectId` query parameter. If the callback never arrives, it throws **“Failed to create project.”**

That message alone does **not** establish whether the Cloud console rejected project creation or the browser failed to return the callback. The authenticated `serverpod cloud project list` currently reports **No projects available**, so there is no project to link or deploy. Do not repeat `launch` until a project is visible in the list.

## Current deployment configuration

- Serverpod version: 4.2.0; Dart: 3.13.5.
- Local server ports: API `8080`, Insights `8081`, Web `8082`.
- The React SPA and health route are registered on `pod.webServer`; expected Cloud URLs are:
  - Web: `https://<project-id>.serverpod.space/`
  - Health: `https://<project-id>.serverpod.space/api/health`
  - Serverpod API host: `https://<project-id>.api.serverpod.space/`
- Vite output goes to `decisiontrace/decisiontrace_server/web/app`.
- The Serverpod template `.gitignore` ignores `web/app`. The official Cloud CLI's default package `.scloudignore` includes `!web/**`; `project link`/`launch` creates the ignore configuration. The actual Cloud file list still must be checked with `--wet-run --show-files`.
- `config/production.yaml` contains the Web listener and placeholder hosts. Serverpod Cloud manages production configuration and database connection variables at runtime; the local production file is not uploaded by the default Cloud ignore rules.
- The project has a `database` configuration section, so the Cloud creation page will preselect its managed PostgreSQL database. It would be an empty Serverpod database; no Supabase data is imported.

## Required manual project-creation step

The CLI is already authenticated. Use the Cloud console to complete project creation once, then let the CLI deploy to that existing project instead of relying on the timed browser callback:

1. Open [Serverpod Cloud Console](https://console.serverpod.dev).
2. Select **New project**.
3. Use the prefilled project ID `decisiontrace` if available. If it is unavailable, choose another unique ID using lowercase letters, digits, and hyphens (for example, `decisiontrace-hackverse26`).
4. Review the plan and database settings. The first eligible Starter project has a documented one-month free trial without a credit card. The database is preselected from this project's configuration; it will not contain Supabase data.
5. Select **Launch Project** only if the shown plan/billing is acceptable. If the console asks for payment details or a paid subscription you have not approved, stop before confirming.
6. Wait for the console to confirm project creation. Then verify `serverpod cloud project list` shows the chosen project ID.

If the console itself reports a creation error, keep its exact error text and do not retry blindly. The CLI timeout is only the missing callback; it does not reveal the console's underlying error.

## Deploy after the project exists

From the repository root:

```bash
npm run build:serverpod
```

Then link and inspect the Serverpod workspace:

```bash
cd decisiontrace
serverpod cloud project link <project-id>
serverpod cloud deploy --wet-run --show-files
```

Confirm the file listing contains `decisiontrace_server/web/app/index.html` and its assets. Then deploy to the existing project:

```bash
serverpod cloud launch --project <project-id>
```

Because the project already exists, `launch` should skip the new-project browser callback and deploy it. Do not claim success until the CLI reports upload, Cloud build, and rollout successful.

## Smoke test after rollout

Replace `<project-id>` with the chosen ID:

```bash
curl -i https://<project-id>.serverpod.space/
curl -i https://<project-id>.serverpod.space/api/health
```

Expected: homepage `200` with the React HTML shell; health `200` with `{"status":"ok"}`. Also open a React route such as `/app/meetings` in a browser to verify SPA fallback.

Unknown `/api/...` paths currently return `501` JSON rather than the SPA HTML. This avoids a false `200` response, but it does not replace the missing application APIs.

## Functionality and secrets

- The frontend currently uses same-origin `/api/...` requests; it does not point at a separate Express host. Only `/api/health` is implemented in Serverpod. Other app workflows will return `501` until migrated.
- `server/.env` currently lacks Supabase URL/service-role settings, so live Supabase auth/database inspection and safe data migration cannot be performed. No user data or environment files were deleted.
- Gemini can be configured later as an encrypted Cloud password and read with `session.serverpod.getPassword('geminiApiKey')`. The current Gemini implementation remains in Express, so configuring a Cloud key now would not make AI analysis work.
- Never put Gemini or Supabase service-role credentials in Vite variables or source. Use `serverpod cloud password set geminiApiKey --from-file <private-file>` only after the Serverpod Gemini code is implemented.

## Verified locally

- `npm test` — PASS, 7 tests.
- `npm run build:serverpod` — PASS.
- `dart analyze` — PASS.
- `dart test` — PASS.
- Local HTTP checks — PASS for `/api/health` (`200` JSON), `/` and `/app/meetings` (SPA HTML), and `/api/workspace` (`501` JSON).
- Cloud project creation, Cloud package dry-run, Cloud build, rollout, and live URL checks — NOT VERIFIED.

## Official references

- [Serverpod Cloud launch](https://docs.serverpod.dev/cloud/getting-started/launch)
- [Cloud deployment package and `.scloudignore`](https://docs.serverpod.dev/cloud/concepts/deployments)
- [Serverpod Cloud database](https://docs.serverpod.dev/cloud/concepts/database)
- [Cloud plans and trial](https://docs.serverpod.dev/cloud/concepts/plans-and-billing)
- [Cloud passwords and secrets](https://docs.serverpod.dev/cloud/concepts/passwords-secrets-env-vars)
