# DecisionTrace Serverpod Cloud Deployment

## Status

The Serverpod 4.2 server/client workspace is scaffolded under `decisiontrace/`. The React frontend remains at the repository root. A local proof confirms that the Serverpod web server can serve the Vite build, return a JSON health response, and fall back to `index.html` for a React Router path.

This is **not a completed migration or deployment**. Existing data APIs, authentication, database models, Gemini analysis, legacy import, Cloud packaging, and Cloud deployment have not yet been ported or verified. The current Express/Supabase application remains the functional backend.

The Serverpod Cloud CLI 1.7.0 is installed and authenticated. The Cloud project list is empty. The previous launch failure was traced to the CLI waiting five minutes for the browser to redirect to its local callback with a project ID; no project is currently available to deploy.

## Architecture

- React/Vite source: repository-root `src/`.
- Serverpod server: `decisiontrace/decisiontrace_server/`.
- Generated Dart client: `decisiontrace/decisiontrace_client/`; React does not consume this Dart client.
- React production build: `decisiontrace/decisiontrace_server/web/app/`.
- Serverpod web routes: `SpaRoute` serves the React app and deep-link fallback; `/api/health` is the only implemented application endpoint. Other `/api/**` paths return an explicit `501` JSON response.
- Target deployment: Serverpod Cloud Web URL serves the SPA; Serverpod Cloud API/database host the migrated backend. No other frontend hosting provider is part of this plan.

## Ports and production routing

- Local API server: `8080`; local Insights server: `8081`; local Web server: `8082`.
- The React SPA and `/api/health` are registered on `pod.webServer`, so the Cloud smoke-test paths are on the **Web URL**: `https://<project-id>.serverpod.space/` and `https://<project-id>.serverpod.space/api/health`.
- Serverpod Cloud also publishes a separate API URL at `https://<project-id>.api.serverpod.space/`. The current React `fetch` calls target same-origin `/api/...`; only the health route exists in Serverpod, so the remaining app APIs will not work there yet.
- The production config template now includes the web listener on port `8082` and project-ID host placeholders. Cloud manages production config at runtime; replace placeholders for non-Cloud hosting, and verify Cloud routing after the project is created.
- The generated Dockerfile exposes ports `8080`, `8081`, and `8082`, and copies `web/`; however Serverpod Cloud packages the Dart workspace itself rather than relying on this Dockerfile.

## React asset packaging

The Serverpod template's `.gitignore` ignores `web/app`. Serverpod Cloud's official default package `.scloudignore` opts `!web/**` back in, and Cloud creates that file when launching/linking if it does not exist. Build the React app **before** `serverpod cloud launch` or `serverpod cloud deploy`, then use `serverpod cloud deploy --wet-run --show-files` after login/project linking to verify the asset list. That Cloud dry-run has not been run yet because it requires authenticated project context.

The Cloud CLI supports `project.scripts.pre_deploy` in `scloud.yaml`; a Vite build hook can be added after `cloud launch` creates and links that file. For the first deploy, the safe known sequence is to run `npm run build:serverpod` from the repository root before launching.

## Local development and smoke test

From the repository root:

```bash
npm run build:serverpod
cd decisiontrace/decisiontrace_server
serverpod runner start
```

The local web URL is `http://localhost:8082`. Check `/`, a React client-side path such as `/decisions/demo-id`, and `/api/health`. Stop the temporary runner with `serverpod runner stop`.

The existing `npm run dev` proxy and Express backend are still used by the current application. They have not yet been switched to the incomplete Serverpod API.

## Environment and secrets

Names only; do not commit real values or paste them into chat.

- Current app/frontend: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, optional `VITE_API_URL`.
- Current Express backend while it remains active: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `PORT`, `CLIENT_URL`.
- Serverpod Cloud target: configure `GEMINI_API_KEY` through the Serverpod Cloud secret mechanism after the Gemini endpoint is ported. Use the Cloud-managed database configuration; do not hardcode a database password.
- If Supabase Auth is retained after migration, its required project URL and server-only verification credential must remain in server-side configuration. This choice is pending inspection of the live Supabase project and data.

The environment example files have been changed to inert placeholders. Rotate any value that was genuine if it was previously shared or committed.

Serverpod Cloud supports encrypted passwords read with `session.serverpod.getPassword('geminiApiKey')` and encrypted environment secrets. When Gemini is ported, use the password tier for the key (or a Cloud secret if the selected SDK requires `Platform.environment`); the current Gemini implementation is still in Express, so no Serverpod-side key is needed yet.

## Database and authentication

The Serverpod database schema/migrations are not implemented yet. The existing Supabase SQL migration is present but has not been applied or verified against a live Supabase project in this workspace. The actual user/data inventory is unknown.

Do not delete or overwrite Supabase records. Before choosing account continuity or migration behavior:

1. Configure the existing local `server/.env` privately with the Supabase project settings (never send the values in chat), or provide a sanitized export in the workspace.
2. Verify the source schema, users, and record counts; create and verify a restorable backup.
3. Decide whether to retain Supabase Auth or re-enroll users with a new auth provider.
4. Map account IDs and import data into Serverpod only after that decision and a tested import plan.

## Cloud deployment

No Serverpod Cloud project, secrets, deployment, or live URL has been created or verified. The CLI is authenticated, but project creation must be completed in the Cloud console before deployment can proceed. Cloud deployment of the static UI/health route can happen before the full API migration, with the functional limitations clearly stated.

Owner actions required later:

1. In the Cloud console, create a project and select an available project ID; review the plan/database settings.
2. If the first Starter free trial is available, it is documented as one month without a card. Stop if the console requests payment or a paid plan that you have not approved.
3. Build from the repository root with `npm run build:serverpod`; link the project from `decisiontrace/` and run the Cloud dry-run file listing.
4. Deploy to that existing project with `serverpod cloud launch --project <project-id>`. This bypasses the new-project callback that timed out.
5. Configure Cloud secrets only when the corresponding feature is ported. Never paste secrets into chat or source.
6. Verify the Cloud-generated Web URL, homepage, health route, and actual API limitations.

Deployment validation must test the SPA root and deep links, API availability from the Web URL, auth/session restoration, user isolation, CRUD, reviewed meeting save, Gemini analysis, and legacy import. No result or URL should be claimed until each check has been executed.

## Current validation

- `npm run build:serverpod` — PASS.
- `npm run build` — PASS.
- `npm test` — PASS, 7 tests.
- `dart analyze` — PASS.
- `dart test` — PASS.
- Local Serverpod HTTP smoke checks: PASS for JSON health, SPA root, a React route fallback, and generated JS/CSS files.
- Cloud CLI authenticated; `serverpod cloud project list` — no projects available.
- Cloud launch timeout source verified in CLI 1.7.0: five-minute local callback wait for `projectId`. No Cloud upload dry-run/build or deployment was attempted.
- Supabase connection, authentication, data CRUD, and Gemini through Serverpod — NOT TESTED.

## Official references

- [Serverpod 4.2 deploy to Serverpod Cloud](https://docs.serverpod.dev/deployments/deploy-to-serverpod-cloud)
- [Launch your first Cloud app](https://docs.serverpod.dev/cloud/getting-started/launch)
- [Cloud deployment package contents and `.scloudignore`](https://docs.serverpod.dev/cloud/concepts/deployments)
- [Ship non-Dart files](https://docs.serverpod.dev/cloud/guides/ship-non-dart-files)
- [Managed PostgreSQL and runtime connection settings](https://docs.serverpod.dev/cloud/concepts/database)
- [Cloud passwords, secrets, and environment variables](https://docs.serverpod.dev/cloud/concepts/passwords-secrets-env-vars)
- [Plans and billing / free trial](https://docs.serverpod.dev/cloud/concepts/plans-and-billing)
- [Pre-deploy hooks](https://docs.serverpod.dev/cloud/concepts/deployment-hooks)
