# Block 1 audit

## Inputs reviewed

- Original dashboard source archive and its bundled synthetic dashboard export.
- Supplied frontend, backend and docs GitHub archives. The frontend question files contain three survey variants, each with 31 items including HP1; there is no supplied quiz scoring key.
- Overleaf project notes and study-procedure materials from the previously reviewed project bundle.
- Signal export dated 27 November 2026 for the SPARQ name and team roles.
- User-provided dashboard screenshots dated 27 November 2026.

## 2026-12-02 · Signal feedback incorporated

- The overview now prioritizes core figures and three dynamic synthetic patterns; every pattern opens its topic evidence. Results refresh with team and wording filters.
- The scale text identifies the item-specific scoring key and defines 0–3 as alignment levels. It says directly that means exclude opt-outs and that synthetic answers cannot establish real-world behaviour or causes.
- Topic cards and the full matrix are opt-in disclosures, which keeps the page shorter at first glance while preserving all 30 questions, counts, charts and comparisons.
- Manager prompts now begin with a topic selected from the current view and ask managers to check work context and review any agreed change with the team. A live preference summary clarifies what intensity, measure shape, scope and team context change in the draft. No suggestion is treated as a decision or employee assessment.

## Changes from the latest screenshots

- Answer distribution tracks now receive their score-specific color; the earlier screenshot showed only gray tracks because the fill had no swatch value.
- The matrix header now shows four computed findings rather than leaving most of its width empty.
- Team and Order by controls and matrix values use larger type.
- Five synthetic Sales item distributions move one answer from score 3 to score 2 so that no displayed category gap rounds to 0.00. Counts, skipped answers, total response opportunities, scoring values and formula remain unchanged.
- The team bio for Matthias Möhr now reads “Notes, corrections and feedback.” Imprint lists the project team and the 2026 copyright line.
- Geometric icons animate with transform-based motion and glowing strokes in non-chart areas; the orbit continues to move. The pause button and reduced-motion preference can stop motion.

## Manager portal and study boundaries

- Managers can choose intensity, proposal shape, scope and team context to prepare one of 54 fixed reports from all 30 synthetic items; optional notes may lightly adapt the first report, which then becomes read-only.
- The draft makes its synthetic-data status explicit, distinguishes evidence from interpretation, frames next steps as discussion options and leaves the decision with the manager.
- The Chrome built-in Prompt API adapter can write/refine reports and semantically search questions locally when available. Safari and other browsers use a pinned Transformers.js/Qwen ONNX model, with CPU inference in a background worker for Safari and optional WebGPU elsewhere. First Safari use downloads about 500–800 MB of runtime/model assets; prompt data stays in the browser.
- An optional server-side model adapter uses a configurable OpenAI-compatible endpoint, temperature 0.82 for fresh report wording, and temperature 0.15 for AI question search. No provider credentials are included.
- The portal requires an environment-configured passphrase. API keys stay server-side; sessions are HttpOnly, SameSite and time limited. Requests are rate-limited and same-origin checked.
- Search is typo tolerant locally and has an explicit AI-search action. It uses the Safari/Chrome on-device model by default when available; server search requires sign-in and explicit server-mode selection.
- The portal only offers copy and an email-composer link. It does not send or store a message automatically. The manager must review the draft and send from their own email client.
- The selected generation mode is shown in the page. On-device prompts stay in the browser. Server mode sends manager text and synthetic summaries to the configured AI provider; the provider's retention terms depend on the deployment choice. A model failure never silently switches between on-device and server modes.
- The study view hides the manager portal and practice quiz. This is only a presentation mode; it does not implement study consent or allocation.

## Data and score checks

- The dashboard contains 48 synthetic respondents: 24 in each team, 30 answer opportunities each (1,440 overall).
- “Prefer not to answer” remains visible and is excluded from the mean.
- The requested five one-answer offsets are disclosed; adjusted role-specific combined mean is 1.9091 / 3 (displayed 1.91) with 1,320 scored and 120 skipped answers.
- The full comparison covers 120 item distributions and 60 aggregates. Totals and skip counts match the reference; the five documented synthetic shifts lower Sales' displayed mean by one point each. Every category gap stays non-zero at two-decimal display precision.
- The largest gap remains Incident reporting. It is a property of synthetic demo data and cannot be treated as a measured team finding.

## Question and simulator behavior

- Search covers all three wording forms, answer choices, topic labels and local topic aliases; typo distance is tolerated. With a signed-in AI connection, semantic results replace the local match set.
- The simulator randomizes question order and substantive answer order while keeping “Prefer not to answer” last. It supports review, edits and restart; it does not grade. The full round includes the supplied attention check.
- The dashboard's first password item wording differs from the supplied GitHub question bank. Dashboard summaries retain snapshot wording; the practice quiz uses GitHub wording.

## Deployment boundary

The source package includes a protected Node server, but credentials and the manager passphrase must be configured at the deployment host for server AI. On-device AI can work without that server in supported Safari and Chrome versions. The current hosted dashboard was not updated and support for running a same-origin backend or allowing model-asset CDN requests on that host has not been verified.
