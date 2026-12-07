# SPARQ dashboard · deploy and preview

## Manager report flow

The portal contains 54 deterministic report variants, one for each action intensity × measure shape × scope × team combination. The 10-sentence base report is calculated from all 30 synthetic items and displayed in three paragraphs. It does not use AI by default.

Optional additional notes are considered only before the first report is prepared for that combination. With notes present, Groq receives the selected prepared text and the note, once. The output must retain the figures, three paragraphs and evidence boundaries; otherwise the predefined report is used. The result is fixed and read-only for the browser tab session. There is no report rewrite action or manual report editor.

The recipient email and **Open email to send** link remain. The link opens the device's email composer; it cannot send automatically. Copying is also supported.

## OpenAI chatbot configuration

The separate chat widget uses the protected server route and streams responses from the OpenAI Responses API. The default is `gpt-5.6-luna` with medium reasoning effort. It only discusses dashboard results; it cannot write or modify a report.

Configure these private server variables:

- `SPARQ_MANAGER_PASSWORD` — required for manager sign-in
- `AI_API_KEY` — OpenAI API key required for GPT-5.6 Luna
- `AI_MODEL` — optional model override; defaults to `gpt-5.6-luna`
- `AI_REASONING_EFFORT` — optional reasoning level; defaults to `medium`
- `GROQ_API_KEY` — optional server-side Groq key for note adaptation

The OpenAI API key is not configured in this local package environment. Until it is added on the host, the chat status explains that the selected model is not connected. A Groq key cannot authenticate to OpenAI. ChatGPT subscription billing and API billing are separate; API credits may be available to eligible subscriptions after activation.

Use Node.js 20+ and publish the server at the same HTTPS origin as the dashboard. Configure these variables in the hosting provider's private server environment, then run `npm start`; do not put secret values in the HTML, JavaScript, ZIP, or Signal.

For container hosts, set `HOST=0.0.0.0`; use the platform-provided `PORT` (the local default is 8080). The included server serves the dashboard and all API routes from one origin. Static hosting alone cannot provide the protected chatbot or report-note proxy.

## Data and privacy notes

All dashboard values are synthetic. The chatbot sends compact aggregates for all 30 items and recent chat messages to the configured OpenAI API. Groq receives only the selected predefined report and the manager's optional note. Provider data-handling and billing terms apply. The report cache is held in `sessionStorage` for the current browser tab; clearing the tab session removes it.

`?study=1` hides the practice quiz and manager portal for study presentation; it does not replace protocol controls. The practice questionnaire is synchronized with the docs but remains an ungraded demonstration. The backend archive's local account database is excluded from the deployable package.

The hosted `hcpsl.janishutz.com` site has not been changed or tested in this task.
