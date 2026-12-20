# A.U.R.A Jarvis — free-first integrated assistant

This directory contains the Jarvis engine, an isolated demo, and optional API experiments. The free-first Jarvis integration is wired into app.js on this branch through a guarded AuraHostAdapter. It reads and changes the actual workspace only through existing app persistence functions. The branch does not change main, the deployed site, Firebase production configuration, or the notification scheduler.

## Current capabilities

- Persian-first responsive chat interface with Persian/English digit normalization, quick request chips, distinct message roles, and theme-aware styling for all five A.U.R.A themes in light and dark modes.
- Read task/routine listing and workspace analysis against the signed-in A.U.R.A workspace when opened from the integrated branch.
- Detection of overdue tasks, today's tasks, high-priority tasks, undated tasks, and exact same-time collisions; a daily overdue summary is shown inside Jarvis when the workspace is opened.
- Task creation, editing, completion, and deletion with confirmation; deletion uses a stronger confirmation policy. Routine creation, schedule/time/day editing, and deletion are also confirmation-gated.
- Bounded, workspace-separated local conversation history with graceful fallback when browser storage is unavailable.
- Confirmation requests expire after ten minutes; only the latest 20 pending requests are retained, and deletion requires a stronger confirmation.
- Explicit adapter boundary. Only the host adapter touches app data, and it calls the app's established persist() path.
- In-memory adapter and sample data for isolated demonstration.
- Automated Node tests for validation, permissions, task/routine parsing and editing, analysis, host bridge errors, and one-time confirmations.


## Persian command examples

The deterministic free mode supports these command patterns (wording can vary, but keep the target clear):

- **Read:** «تسک‌های من را نشان بده»، «روتین‌های من را نشان بده»، «برنامه امروز را نشان بده»، «برنامه‌ام را تحلیل کن»، «کارهای عقب‌افتاده را پیدا کن».
- **Create a task:** «برای فردا مطالعه فیزیک را ساعت ۱۸:۰۰ ثبت کن» or «تسک جدید بساز: مرور فصل اول فردا ساعت ۱۸:۳۰».
- **Edit a task:** «ویرایش کن مطالعه به مطالعه فردا ساعت ۱۹:۰۰»، «اولویت تسک مطالعه رو بالا ببر»، «تسک مطالعه رو ساعت ۱۸:۳۰ کن»، «تسک مطالعه رو برای فردا ساعت ۱۹:۰۰ تنظیم کن».
- **Complete / delete a task:** «تسک مطالعه را تکمیل کن»، «تسک مطالعه را حذف کن».
- **Create a routine:** «روتین جدید بساز: ورزش شنبه و دوشنبه ساعت ۰۷:۳۰».
- **Edit a routine:** «روتین ورزش رو به هفتگی تغییر بده و فقط روزهای شنبه و یکشنبه»، «روتین ورزش رو فقط شنبه و یکشنبه کن»، «روتین ورزش رو ساعت ۱۰am کن»، «روتین ورزش رو روزانه کن».
- **Delete a routine:** «روتین ورزش رو حذف کن».

Every change is previewed before execution. Task and routine deletion use the stronger confirmation path. If a name matches multiple records, Jarvis asks for a more specific name rather than guessing.

## Free-first operation (no API purchase required)

The integrated Jarvis in the A.U.R.A app does not call OpenAI or any paid AI API. Its default engine is local deterministic JavaScript: Persian/English digit normalization, natural-command patterns, task/routine lookup, workspace analysis, overdue detection, exact-time conflict detection, and confirmation-gated actions. It works without an API key, paid account, external AI service, or separate AI Worker.

The separate files core/openai-client.js and api/worker.js are optional experiments only. They are not required by the integrated app, are not deployed, and must not be deployed or configured unless a separately approved future decision is made. Do not add an API key to the repository or browser code.

### What the free version can and cannot do

- It can understand supported task/routine commands, inspect the real A.U.R.A workspace, analyze schedules, identify overdue tasks and collisions, and propose changes for confirmation.
- It can keep a bounded conversation history locally in the browser.
- It can show overdue-task reminders in the Jarvis chat when the app is opened; reminders are not push notifications.
- It does not have a general-purpose trained language model. Open-ended knowledge questions, flexible reasoning, and unrestricted ChatGPT-style conversation are not equivalent to a hosted LLM.
- It runs inside the open A.U.R.A app. It does not keep executing tasks in the background after the app is closed or the device is off; that would require a separately designed and approved server-side agent.
- If a request is outside the supported command patterns, Jarvis should explain its available capabilities rather than pretend it understood.

No API billing is triggered by the integrated free mode.
## Running the isolated demo

Serve the repository root with any static HTTP server and open `jarvis/ui/`. ES modules generally do not run from `file://`. The demo uses sample in-memory data only and never connects to real A.U.R.A data.

## Tests

From the `jarvis` directory, run:

```sh
node --test tests/*.test.mjs
```

## Production integration contract

The host application must explicitly instantiate `AuraHostAdapter` with an object implementing `listTasks`, `listRoutines`, `createTask`, `updateTask`, `completeTask`, `deleteTask`, `createRoutine`, `updateRoutine`, and `deleteRoutine`. The host methods must enforce the existing A.U.R.A validation, persistence, tombstone, and cloud-sync paths. Do not bind these methods directly to raw arrays or bypass existing save functions.

The integrated branch includes guarded Jarvis wiring in app.js and styling in styles.css. All changes remain on jarvis/complete-build; they are not in main and are not deployed. The notification Worker and service-worker cache are untouched.
