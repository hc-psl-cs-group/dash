# Compact dashboard review

The dashboard now leads with three compact metric cards comparing the pooled result, ML Engineering and Sales for both wording versions. One merged comparison panel shows pooled and team answer distributions with their means. A ranked topic chart and styled finding buttons come before topic cards.

Topics, chart rows, finding cards and the search button open one question explorer dialog. It shares category chips, local typo-tolerant search, team selection, wording selection and expandable answer details. Questions are not built on initial load. Native modal dialogs provide Escape handling and focus containment; closing restores the opener without scrolling away.

The large hero, navigation list, team biographies, quiz, disabled browser AI search and duplicate distribution/matrix displays are removed from the user flow. Methodology is a readable dialog without disclosure controls, using survey terminology. The manager portal is now an explicitly local discussion report dialog with plain labels, local generation, copying and text download. No external AI request is used by this interface. Existing protected backend APIs remain available for compatibility.

The original synthetic count model is preserved. Root and public HTML/CSS/JS mirrors are synchronized. The previous tests requiring a removed chatbot/quiz interface are retired, and the model, rendered UI and server HTML checks are updated. `npm test` executes the current model, report, CSP, render, server and retained adapter regressions. Image builds run this suite; main pushes publish revision-tagged images.

Validation:
- Real browser, production CSP: metrics, all topics, shared question dialog, category prefiltering, local search, no-results state, team selection, generic wording and report generation passed with no console errors.
- Escape closed the explorer and returned focus to its triggering topic without leaving the body scroll-locked.
- A 390px viewport showed no document or dialog horizontal overflow; report and question dialog layouts were inspected visually. Viewport override reset after checking.
- Automated checks cover all synthetic counts and pooled means, 60 topic/team/wording combinations, 108 report/wording combinations, missing assets, CSP-safe script loading and protected server API behavior.

The production deployment itself is not verified by these local checks. A new published image must be pulled and the deployed container recreated by its operator.
