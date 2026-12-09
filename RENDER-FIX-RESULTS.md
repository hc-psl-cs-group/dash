# Dashboard render fix

Corrects entry point crashes caused by removed HTML targets. Restores initial finding and report preference targets; removes obsolete chatbot, collapsed portal, study and motion controls; removes the deleted topic-explorer access. Adds the missing team response profile and topic priority chart renderers. Root and public entry points are synchronized.

Validated using Node v24.22.3:
- JavaScript syntax and git diff whitespace checks.
- Real entry point execution with a minimal DOM fixture derived from the shipped HTML.
- All six team/wording combinations, all nine topic details, question search.
- All 54 deterministic report preference variants.
- All six quiz set/length combinations through review and completion.

Limitations: the DOM fixture does not validate CSS layout, real event propagation, browser CSP, WASM, server API calls or external AI. Docker access and local listening sockets were denied by the execution sandbox; GitHub DNS was unavailable. The browser blocked file URLs. No Docker rebuild, browser visual verification or GitHub push has been completed in this session.

`install-local.sh` backs up the four modified files in Downloads/dash-check, rebuilds the image, executes the same regression in the image, then replaces only a sparq-dash container on port 8080. It stops if the checkout changed or a different image occupies the port. Its replacement container uses the previously supplied local demo invocation, without server API credentials.
