# QA results · 2026-11-28

## Completed focused checks

- `node tests/model.test.cjs reference/original-dashboard.html` — passed: 120 distributions, 60 aggregate selections, typo search and non-zero displayed team gaps.
- `node tests/report-preview.test.cjs` — passed. Verified 54 keys, deterministic output, three paragraphs, 10 sentences, all-30-item coverage, team-context differences and rejection of changed figures.
- `node tests/report-refinement.test.cjs` — passed. Verified read-only output, one-time note-only Groq flow, per-combination cache, recipient/email controls, responsive portal rules, and GPT-5.6 Luna server wiring.
- `node tests/chat-report-rewrite.test.cjs` — passed. Verified chat remains conversational and has no report rewrite/apply pathway; mocked browser/server SSE checks confirm incremental GPT-5.6 Luna text delivery.
- `node tests/groq-stream.test.cjs` — passed. Verified incremental streaming and the protected same-origin `/api/groq` route; no browser-side key or direct provider fallback remains.
- `node tests/browser-ai.test.cjs` — passed; local models remain available only for semantic search. Mock SSE verified bounded optional-note output, proxy fallback, timed 429 retry and truncated-stream error handling.
- `node --check public/app.js`, `node --check public/report-preview.js`, `node --check server.mjs` — passed.
- Scanned deploy source for embedded API-key patterns — none found.
- HTML ID scan — no duplicate IDs found.

## Not performed

- No live-host request, browser test or deployment was performed, as requested.
- No real OpenAI or Groq provider call was made. The current local environment has no OpenAI API key configured. GPT-5.6 Luna is selected in server code; a configured deployment key and manager passphrase are required for a real chatbot reply.
- `tests/server.test.mjs` was not run because it binds local loopback ports, which this environment previously denied. Its historical results are not evidence of this revision's live API behavior.
- Responsive sizing was corrected in CSS and checked by focused assertions; no screenshot-based browser measurement was performed in this task.

The generated base report does not alter the synthetic data, scoring or existing study caveats. Optional note adaptation cannot replace the original numbers; an invalid or unavailable Groq response falls back to the preset.
