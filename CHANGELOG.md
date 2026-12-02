## 2026-12-02 · Focused first view and clearer interpretation

- Reduced the first dashboard pass to three core figures, three data-driven patterns to check, and a compact plain-language 0–3 scale guide. The scale now points to each item's scoring key instead of implying one universal safer behaviour; means exclude opt-outs, which remain counted separately.
- Moved the nine-topic browser and the full team comparison behind clear disclosure controls. The first patterns adapt to the team and wording filters and open the matching topic evidence on request.
- Replaced duplicated headline findings in the matrix with a simpler score table, clearer scored/opt-out counts, and consistent mean-difference labels.
- Reworked manager prompts around one current topic, a context question, and a joint review question. Added a live summary of the manager's chosen tone, proposal shape, scope and team context; the interface explicitly leaves the decision with the team and manager.
- Kept the existing synthetic values, aggregation and report-generation behavior intact. No API keys, service configuration or quiz scoring were changed.

# Changelog · SPARQ Block 1

## 2026-12-03 · Clearer manager discussion prompts

- Rebuilt the three manager-led prompts as a shorter, easier-to-scan sequence: current focus, context to check, and team decision.
- Added large topic, context and team pictograms with a soft staggered glow; enlarged step labels and card headings while cutting long explanatory copy.
- Kept the dynamic focus topic, its evidence link, and clear wording that synthetic results do not explain causes, assess people or prescribe a measure.

## 2026-12-03 · Simplified initial findings

- Removed the explanatory paragraph below “What stands out” and removed the three compact chart treatments and duplicate supporting count text from those cards.
- Kept the existing finding pictograms and topic names; increased the metric labels, scores and pictograms so each card has one clear focal value.
- Added a gentle glow-and-pulse motion to each pictogram, with staggered timing and the existing reduced-motion preference honored. Underlying synthetic data, calculations, scoring and topic navigation are unchanged.

## 2026-12-03 · Diagram-led initial findings and responsive polish

- Added scale-labelled bar comparisons for team means and pooled topic means, plus a proportional opt-out ring, to “What stands out” and the three headline figures. Existing finding pictograms remain in place; the underlying synthetic answers and scoring are unchanged.
- Added a second pulsing orbit beneath the hero counter, using lightweight transform/opacity motion and honoring pause and reduced-motion settings.
- Reflowed collapsed questions into three compact desktop cards per row (two on medium screens, one on phones); an opened question expands for its full answer detail.
- Increased quiz selector and label sizes, kept the team heading on one line at desktop widths, and shortened/enlarged the scale explanation.
- Local browser smoke check: finding diagrams and pictograms render at 1280px; at 390px the question cards stack without horizontal overflow and expand; quiz controls render at 20px/62px desktop and 17px/56px mobile. No live deployment or API request was made.

## 2026-11-28 · One-time report presets and GPT-5.6 Luna chat

- Replaced report generation, rewrite and manual-edit controls with 54 deterministic, three-paragraph presets based on all 30 synthetic items and the four selected preferences.
- Groq now runs only when a manager supplies additional notes before the first report for a combination. It receives only the preset and the note; its output must preserve all figures and paragraph structure. Failures fall back to the predefined text. Generated reports are cached for the browser tab session and read-only.
- Kept recipient email, copy and email-composer actions; validated recipient addresses and clarified that opening a mail draft does not send it.
- Reconnected Ask SPARQ to a protected, streaming OpenAI Responses API using GPT-5.6 Luna at medium reasoning effort. Chat cannot edit reports; it sends compact item summaries and recent turns.
- Removed the OpenAI report rewrite endpoint and unused browser report/chat generators; fixed manager portal overflow with two-column controls and a one-column mobile layout. Local Qwen remains available only for semantic search.
- Removed the hard-coded Groq credential from browser and server source. Optional report-note adaptation now uses only the protected same-origin `/api/groq` route and a server-side `GROQ_API_KEY`.
- Focused scoring, preset, note-stream, chat-stream and syntax checks passed. No live-host checks or provider calls were made. This environment has no OpenAI API key, so the GPT-5.6 Luna route needs a private server key before it can answer.

---

Historical entries below record earlier versions and are superseded where they describe report rewriting or chatbot providers.



## 2026-11-27 · Direct local Qwen chatbot

- Added **Ask SPARQ**: conversation history, typed messages, suggested questions, Enter-to-send, new chat and **Use as report**.
- Chat uses Qwen2.5 0.5B Instruct locally, with verified findings computed from all 30 synthetic question summaries, up to three relevant question summaries, manager preferences and the current draft. Reports receive all 30 compact item rows. It requires no API key.
- Fixed the reproduced Safari CSP errors for the external runtime and ONNX blob module; included static-host headers and documented server restart requirements.
- Moved browser inference into a background worker and selected CPU/WASM for Safari after an observed WebGPU inference failure.
- Added streaming replies and a Stop button. Prevented overlapping manager chat/report requests, kept chat errors visible, and restored failed messages to the input for retry.

## 2026-11-27 · Manager portal and visual refinement

- Added a manager conversation portal with choices for cautious, balanced or proactive tone; a few larger measures, several smaller measures or a pilot; and organisation-wide, team-specific or compare-first scope.
- Added free-text manager context, fresh AI report generation from all 30 question summaries, further regeneration from manager feedback, a directly editable draft, copy support and an email-composer link. The dashboard never sends email automatically.
- Added server-side, configurable OpenAI-compatible model calls with protected manager sign-in, rate limits, same-origin checks and server-only credentials. The dashboard clearly reports when the AI service or access configuration is missing.
- Added authenticated AI-assisted semantic search with a local fuzzy-search fallback for spelling errors, keywords, all question wording variants and answer choices.
- Replaced the single matrix callout with four data-derived findings: largest team gap, highest pooled topic mean, lowest pooled topic mean and highest scored-answer count.
- Fixed the empty answer-distribution tracks by supplying their score color to the bar fill. Made team and sort controls and matrix values larger.
- Added animated geometric line icons to the findings and manager portal. Motion uses transform/opacity animation, supports the existing pause control and respects reduced-motion settings.
- Replaced Matthias Möhr's profile text with “Notes, corrections and feedback.” Added the project team as a fifth imprint item while keeping the requested 2026 copyright notice.
- Updated methods, assumptions, deployment guidance, audit and group-chat draft to explain synthetic offsets, AI configuration, privacy boundaries and delivery behavior.
- Kept strict anti-framing headers after responsive testing and excluded the supplied backend archive's local account database from the deployable ZIP; the dashboard does not need it.
- Fixed clipping around the study-view and animation controls by moving them into a wrapping toolbar; changed the quiz setup to one column below 900px and increased topic, question and matrix score sizes.
- Kept Generate report usable without private AI credentials: it creates a data-derived local preview using all 30 synthetic items and manager preferences, clearly labelled “not AI.” Configured, authenticated deployments continue to use the model service.

## 2026-11-27 · Safari/Chrome on-device AI

- Added a feature-detected Chrome Prompt API adapter and a Safari-compatible Transformers.js + Qwen2.5 0.5B ONNX fallback for local report writing, refinement and question search.
- Added an explicit report mode selector for on-device AI, protected server AI, and the clearly labelled non-AI local preview.
- Safari first use fetches a pinned local model and runtime (about 500–800 MB depending on the GPU/CPU path); prompts, manager notes and searches stay on-device. Progress is displayed. Safari uses WebAssembly CPU in a background worker after a reproduced GPU inference failure; other browsers may use WebGPU.
- Kept server configuration in the protected environment (`SPARQ_MANAGER_PASSWORD`, `AI_API_KEY`, `AI_MODEL`, optional `AI_CHAT_URL`) and exposed a named server-AI capability in `/api/status` without exposing credentials.
- Made model traffic explicit: on-device prompts stay in the browser; server prompts go to the configured provider only after the manager selects server mode. A failed model request produces a local preview rather than silently sending the draft elsewhere.
- Added an explicit AI search action; device search defaults to on-device AI, while server search requires an authenticated session and the selected server mode. Search continues to tolerate spelling errors locally.
- Added download/progress and Safari/Chrome support messaging, pinned the Transformers.js runtime/model revision, adjusted the server CSP for only the required runtime/model hosts, documented first-use model requirements, and added adapter tests for report context, search IDs, availability and session cleanup.

## Earlier Block 1 rebuild

- Rebranded the dashboard as SPARQ with the locally bundled Comfortaa font, brighter neon colors, geometric forms and animated hero orbit.
- Added large navigable metric cards, a ring chart and proportional distributions, nine topic cards, team analysis, a nine-topic comparison matrix, question filters, scale guidance and visible skip counts.
- Added the GitHub-question practice simulator, optional study view, keyboard focus, reduced-motion support, team descriptions and a 2026 copyright statement.
- Kept the simulator ungraded because no scoring key was included with the supplied question files.

## Release boundary

The refreshed source package is ready for local review and configured deployment. The hosted site was not changed.

## Fast OpenAI chat and instant report

- Added protected `/api/chat` backed by the OpenAI Responses API, using `gpt-6-luna` by default; report generation, refinements and manager chat now share the same provider connection.
- Generate report defaults to an instant data-derived draft from all 30 synthetic items. It includes coverage, team means, topic and item gaps, opt-outs, selected manager preferences, open questions and the synthetic-data interpretation limit.
- Instant revisions apply common concise/detail/tone/topic directions immediately; unsupported free text is carried into the draft for review. It is labelled as a non-AI calculation.
- OpenAI mode is automatically selected after manager sign-in when the server key is configured. The API key remains server-side.
- The live host has no confirmed API key or manager password; OpenAI is wired but not activated there.

## Report refinement now applies the requested changes

- Added a Groq report-writing mode that streams a complete draft from all 30 synthetic questionnaire summaries, manager preferences, the previous draft and the manager’s revision request.
- Arbitrary free-text refinements now trigger a model rewrite when Groq is configured. If AI is not configured or a rewrite fails, the prior draft is preserved and the interface explains the blocker.
- The instant generator no longer inserts raw revision text as a “Manager revision note”; it only applies recognised local style and topic changes.
- Added separate report-writing instructions to preserve evidence, keep findings synthetic, distinguish opt-outs, avoid causal claims and leave decisions open.

## Floating Groq streaming chat

- Moved Ask SPARQ into an always-available bottom-right chat widget with responsive layout, open/close/clear/stop controls, keyboard send, auto-scroll and page-session memory.
- Added incremental Groq SSE reading with `openai/gpt-oss-20b`; assistant/user messages use `textContent` so model output cannot inject HTML.
- Added editable `GROQ_API_KEY` and `SYSTEM_PROMPT` constants at the top of `public/app.js`; CSP allows `api.groq.com`.
- The real Groq key was not supplied. SSE parsing passed a mocked streaming test; no real Groq request or live-site deployment occurred.

## 2026-11-27 · Groq-connected chat and complete report revisions

- Connected the user's supplied Groq key for the prototype; Groq is selected by default for report generation and chat.
- Chat requests that ask to add or change report content now rewrite the **complete** current report from all 30 synthetic question summaries, preferences, manager notes and the previous draft. The result streams in the chat and can replace the editable report with one click.
- Added variable sampling for naturally varied wording. A requested football or Dembélé aside stays separate from survey evidence and uses verified public profile context.
- Added a focused chat-rewrite test that checks the all-30 evidence payload, previous draft, streamed output and apply-to-report action.
- The key is in public browser JavaScript by explicit prototype request. Direct Groq API access from the coding environment was blocked; mock stream/workflow checks passed. The hosted site remains unchanged.

## 2026-11-27 · Safari Groq connection fix

- Added a same-origin `/api/groq` streaming proxy to the Node server and a `/api/status` capability flag so Safari can use the server's network path instead of depending on browser CORS.
- If direct Groq access is blocked, the browser retries through the same-origin proxy. If that route is not deployed or the provider is unavailable, the real error is shown; chat no longer silently launches the slow local Qwen model.
- Kept Groq report generation and full report rewrites connected to all 30 synthetic items, preferences and current manager draft. Failed rewrites preserve the draft.
- Updated deploy notes and the group-chat draft to state that the public host still needs the new server route. Syntax, dashboard, report, streaming and mock-provider integration tests passed. Live Groq responses remain unverified because this environment cannot reach the provider.
- Reduced maximum output budgets for chat/report calls, capped proxy requests, and added one cancellable automatic retry when Groq returns a short TPM `Retry-After`/“try again in” delay.

## 2026-11-27 · Manager review format

- Set every generated manager review and full report rewrite to exactly 10 sentences in one plain-text paragraph, with no tables, headings, bullets, bold or Markdown.
- Added a format check before applying AI output, so a malformed response does not overwrite the current draft. The instant local report now produces the same 10-sentence format.
- Applied the format requirement to Groq, server AI and on-device report prompts. Focused format, report-revision and chat-rewrite checks passed.
- Fixed report routing so either report button sends the existing draft as context, free-text revisions always use AI, and a valid 10-sentence rewrite is not rejected by an unrelated character-count threshold.

## 2026-11-27 · Lower Groq token use

- Kept all 30 topic rows, team means, scored counts and opt-outs while removing repeated question wording and score histograms from Groq input.
- Limited normal chat context to the latest four messages, each up to 700 characters; capped manager context and open draft at 600 and 1,000 characters for normal chat.
- Set normal chat output to 350 tokens and first report drafts to 700; full rewrites get up to 1,200 tokens so the required 10 sentences are less likely to be cut off. The server proxy caps output at 1,200 tokens and also bounds history and message lengths.
- Prompted ordinary chat to answer in one short paragraph of 1–3 sentences unless more detail is requested.
- Raised the full-rewrite completion budget to 1,200 after the 700-token cap risked truncating a 10-sentence manager review; first report drafts stay at 700 and ordinary chat stays at 350.
- Kept the full conversation visible in the widget and preserved the full report rewrite action; only the context sent to Groq is shortened.
- Added focused checks for evidence retention, compact payloads, chat history limits, report generation and proxy limits. A shared organization TPM limit can still return 429 while other requests are consuming quota.
