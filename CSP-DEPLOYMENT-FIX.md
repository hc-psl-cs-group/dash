# CSP deployment diagnosis

The reported blocked-script hash `sha256-oBksRjLXFwwhm2DHsp0OELsq3xH+mpGsvbwLPevVf7Y=` exactly matches the inline app entry point in `public/index.html` at commit `0d112af`. Current main (`38be663` before this change) contains no inline scripts in either HTML entry point. This proves the reported response contains old script content; it does not identify whether the old content comes from a container, proxy, or cache.

The container workflow previously had its push trigger commented out. A push to main therefore did not publish a replacement image. The workflow now builds on main pushes, validates external script assets and render behavior in the image, and publishes both latest and a commit tag. The image carries an OCI revision label and the server reports the same revision at `/api/version` and in `X-SPARQ-Revision`.

Validation on 2026-12-10:
- CSP asset regression, complete render regression, JavaScript syntax and diff checks passed.
- Actual HTTP responses served all five JavaScript assets and retained the strict script CSP.
- In-app browser on the actual local server: 9 topic cards, 30 questions, 0 loading placeholders, 0 console errors.
- Browser interactions opened Internet use details, generated a 1,484-character report and started a quiz question without errors.

Local Docker access is denied in this session. Image build/publish is checked via GitHub Actions after push. Production proxy/cache/container recreation remains the deployment operator's step; production has not been verified by these local checks. Optional on-device AI/WASM model execution was not tested.
