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

## Important AI limitation

This branch does **not** claim to contain a trained language model. The current engine uses deterministic Persian intent parsing. It is a safe functional baseline, not equivalent to a general-purpose LLM. A truly conversational local model requires a separately selected and bundled model/runtime compatible with target devices; downloading a model from an unverified CDN or silently calling an external AI API is deliberately avoided. The model provider interface should be added only after device/browser performance and model licensing are validated.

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
