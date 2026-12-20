# A.U.R.A Jarvis — isolated module

This directory contains a standalone Jarvis subsystem and a demo UI. It is intentionally isolated from the existing A.U.R.A application. No production files, Firebase configuration, Cloudflare Worker, notification scheduler, or service-worker cache are changed.

## Current capabilities

- Persian-first chat interface with Persian/English digit normalization.
- Read-only task/routine listing and workspace analysis.
- Detection of overdue tasks, today's tasks, high-priority tasks, undated tasks, and exact same-time collisions.
- Proposed task creation, completion, and deletion with confirmation; deletion uses a stronger confirmation policy.
- Bounded local conversation history with graceful fallback when browser storage is unavailable.
- Explicit adapter boundary. The engine cannot reach into A.U.R.A globals or mutate app state directly.
- In-memory adapter and sample data for isolated demonstration.
- Automated Node tests for validation, permissions, parsing, analysis, host bridge errors, and one-time confirmations.

## OpenAI API integration (isolated; not deployed)

The branch now includes an OpenAI Responses API client and a separate Cloudflare Worker proxy:

- `core/openai-client.js` sends requests to the configured Jarvis Worker and authenticates with a Firebase ID token.
- `api/worker.js` verifies Firebase ID tokens, checks the exact allowed browser origin, limits request size, applies a per-user request throttle, and calls the OpenAI Responses API.
- The API key is read only from the Worker secret `OPENAI_API_KEY`; it is never shipped to the browser or committed to Git.
- The default model is `gpt-6.2-sol` with low reasoning effort. The model can be changed through the Worker variable `OPENAI_MODEL`.
- Structured Outputs constrain the model to known Jarvis intents. The model cannot execute actions directly; the existing permission layer still requires confirmation before any task or routine mutation.
- By default, only the current message is sent. The demo has an unchecked consent option to send the recent conversation and a small, sanitized workspace summary for better context.
- Responses API requests set `store: false` and request the `omni-moderation-latest` safety check for both input and generated output. High-risk categories are blocked with a short safe response. This is a baseline safeguard, not a complete under-18 safety program. It does not mean zero data processing or zero abuse-monitoring retention; review current OpenAI API data controls before enabling real user data.

### Required configuration before any deployment

This Worker is separate from the existing notification scheduler and has **not** been deployed. Do not reuse or modify `aura-notification-scheduler`.

1. Create a separate Cloudflare Worker using `api/wrangler.toml`.
2. Add `OPENAI_API_KEY` as a Cloudflare Secret (never as a plain variable).
3. Set `ALLOWED_ORIGINS` to the exact origin(s) that should be allowed to call the Worker.
4. Keep `FIREBASE_PROJECT_ID` set to the A.U.R.A Firebase project.
5. Configure a durable Cloudflare rate limit / KV-backed rate limiter before production; the in-memory fallback is per-isolate and is not a production abuse-control system.
6. Connect the existing Firebase Auth token provider through `window.AURA_JARVIS_CONFIG = { apiUrl, getIdToken }` only in the approved host integration.
7. Test with a separate non-production account and a strict API spending limit before enabling any real workspace data.

Example secret command (run only in the separate Jarvis Worker environment):

```sh
npx wrangler secret put OPENAI_API_KEY --config jarvis/api/wrangler.toml
```

The API Platform is billed separately from ChatGPT. Model prices and availability can change; verify the current API pricing and account model access before enabling billing.

### Important age and privacy safeguards

The OpenAI terms require parental/guardian permission for users under 18. OpenAI also publishes additional safety guidance for API applications serving minors. This branch is an isolated engineering prototype: do not deploy it for a minor or send real personal/workspace data until the account owner/guardian has reviewed and approved API use, billing, privacy disclosures, age-appropriate safeguards, and monitoring requirements. The current branch does not yet claim to satisfy every under-18 production safeguard.

## Important AI limitation

This branch does **not** claim to contain a trained language model. The deterministic Persian intent parser remains as a fallback when the API is unavailable. The OpenAI client can provide natural-language interpretation and conversation replies when the separate Worker is correctly configured, but this branch is still not integrated with the live A.U.R.A app and uses sample in-memory data in its demo.

## Running the isolated demo

Serve the repository root with any static HTTP server and open `jarvis/ui/`. ES modules generally do not run from `file://`. The demo uses sample in-memory data only and never connects to real A.U.R.A data.

## Tests

From the `jarvis` directory, run:

```sh
node --test tests/*.test.mjs
```

## Production integration contract

The host application must explicitly instantiate `AuraHostAdapter` with an object implementing `listTasks`, `listRoutines`, `createTask`, `updateTask`, `completeTask`, `deleteTask`, `createRoutine`, `updateRoutine`, and `deleteRoutine`. The host methods must enforce the existing A.U.R.A validation, persistence, tombstone, and cloud-sync paths. Do not bind these methods directly to raw arrays or bypass existing save functions.

The module does not automatically integrate into `index.html` or `app.js`. That final wiring is intentionally separate so this branch cannot affect the live application until reviewed and approved.
