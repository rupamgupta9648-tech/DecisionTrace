# DecisionTrace

**Every decision has a story. Never lose it.**

DecisionTrace is an AI-powered Decision Intelligence and Accountability Platform that turns raw meeting transcripts into structured, evidence-backed decision records — capturing what was agreed upon, why it was made, who is responsible, and what needs to happen next.

---

## Project Status

- **Phase 1:** Project Foundation — Complete
- **Phase 2:** UI/UX Development — Complete
- **Phase 3:** AI Meeting Analyzer — Complete (backend + frontend wired and verified against Gemini; browser UI interactive check pending server restart)
- **Next:** Supabase persistence & backend authentication (not yet implemented)

---

## Environment Configuration

Configure `server/.env` (excluded from Git via `.gitignore`):

```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=5001
```

- `GEMINI_API_KEY` is read **only** on the Express backend and is never sent to the browser or logged.
- `PORT=5001` avoids macOS AirPlay Receiver, which commonly occupies port `5000`.
- `GEMINI_MODEL=gemini-3.5-flash-lite` is used because Google returned HTTP `404` deprecating `gemini-2.5-flash` for new keys.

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

## Known Limitations

- Data saved from the analyzer currently persists locally in browser `localStorage` (Supabase backend database/auth is planned for the next phase).
- If an older Node server instance is still running on port `5001`, restart it (`npm run server`) so the updated `POST /api/analyze-meeting` schema is active.
- Interactive end-to-end clicking inside a live browser window was not run in this CLI session.
# DecisionTrace
