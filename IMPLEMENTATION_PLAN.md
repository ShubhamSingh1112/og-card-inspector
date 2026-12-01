# OG Inspector — Implementation Plan and Progress Guide

This file is the shared source of truth for product scope, phase status, decisions, and validation. Update it when requirements change. Work one phase at a time; do not begin the next phase until the user approves it.

**Last updated:** 2026-12-01  
**Current phase:** Phase 6 — Sitemap and multi-page scanning  
**Next planned phase:** Phase 7 — Monitoring and alerts, after Phase 6 and Phase 5 deployment gates are verified  
**Project stack:** Next.js 16 App Router, React 19, TypeScript, Bun, Clerk authentication; deployed with a Vercel-compatible setup. No database or payment provider is currently integrated.

## Progress board

| Phase | Status | Notes |
|---|---|---|
| 0. Repository audit | Complete | Existing architecture and gaps were reviewed before implementation. |
| 1. Dependable inspector | Complete | Safe URL fetching, metadata extraction, image checks, explainable health report, and tests are in place. |
| 2. Actionable fixes | Complete | Grounded editable values, copyable HTML and Next.js App Router output, and reinspection comparison are in place. |
| 3. Image Studio | Implemented; browser verification pending | Three layouts, three palettes, logo upload, inspection prefill, PNG download, and published-image metadata output are implemented. Smooth touch scrolling and stale service-worker chunk caching were corrected. Hard-refresh the existing browser tab once to clear its old worker-controlled chunks, then verify touch scrolling and image download in the browser. |
| 4. Authentication and entitlements | Complete; production configuration review pending | Clerk routes, account protection, server-side plan resolution, and `.env.local` credentials are in place. The user confirmed the interactive sign-in/account flow works in real-user testing. Review allowed sign-in methods and redirect URLs in the Clerk Dashboard before production. |
| 5. Usage limits and abuse protection | Implemented; activation/integration verification pending | Atomic Upstash quotas, trusted Vercel IP identification, configurable caps, HMAC identifiers, and cache-aware preview counting are implemented. Enforcement remains off until credentials and live Redis/Vercel tests are complete. |
| 6. Sitemap scanning | Implemented; live quota verification pending | Dedicated sitemap discovery, bounded URL selection, sequential inspection, filters, partial results, and CSV export are implemented. The feature requires active Phase 5 quotas. |
| 7. Monitoring and alerts | Planned | Recurring checks, history, and alerts; depends on storage, scheduling, and cost decisions. |
| 8. Hosted dynamic OG image API | Planned — later | Defer until image creation, entitlements, and abuse controls are stable. |
| 9. Paid subscriptions | Approval required before implementation | Provider, business eligibility, settlement, pricing, and billing behavior need review first. |
| 10. Reports, API, developer workflow | Planned — later | Consider only after core inspection and plan controls are reliable. |
| 11. Quality and release readiness | Planned | Accessibility, operational, security, and release checks before public launch. |

## Commercial brutalist visual refresh

**Status: Implemented; browser verification pending.**

- [x] Preserve all existing routes, inspector submissions, studio controls, downloads, forms, FAQ behavior, theme behavior, and cookie preferences.
- [x] Add a dark-first commercial-neubrutalist visual system with the existing cream and red palette family.
- [x] Add a marquee proof rail and a relevant three-step visual workflow section.
- [x] Add Framer Motion entrance transitions, GSAP reveals, Lenis scrolling, magnetic micro-interactions, spotlight tracking, and View Transitions API route transitions.
- [x] Keep native touch scrolling, mobile layouts, reduced-motion behavior, keyboard focus, and existing accessibility labels intact.
- [x] Complete a desktop/mobile browser pass for the visual refresh, theme and consent controls, Image Studio route, and mobile overflow.

## Product goal

Build an affordable, dependable social-sharing quality tool for developers, freelancers, agencies, and website owners. The intended user workflow is:

**Inspect → Diagnose → Fix → Create → Verify → Monitor**

Image Studio already exists and must be improved in place. Preserve working routes and features; avoid unnecessary dependencies, paid services, AI image APIs, databases, and background services. Do not claim simulated previews exactly match platform rendering. Do not change prices, quotas, or plan behavior without explicit agreement.

## Repository snapshot

- The app uses Next.js App Router, React, TypeScript, and Bun.
- The homepage contains the URL inspector and social previews. Related routes include `/create`, `/contact`, `/terms`, `/privacy`, and `/cookies`.
- Server routes include scrape, image preview, contact, and subscription/waitlist endpoints.
- Inspection uses bounded server-side public URL fetching, metadata extraction, social image validation, and a health report.
- Image Studio renders a PNG in the browser; it does not upload or host generated images.
- GSAP and Lenis are installed. Lenis requires its animation loop and stylesheet; these are now configured.
- A PWA service worker provides an offline fallback. It must not cache Next.js JavaScript chunks because stale module graphs can break runtime loading.
- Tests are Bun tests in `tests/`. Available checks are `bun test`, `bun run lint`, `bun run typecheck`, and `bun run build`.
- Clerk is integrated in code; it remains inactive until both Clerk keys are provided. No account database, scheduler, billing provider, or browser end-to-end test framework is currently configured.
- README deployment guidance describes a Vercel-compatible deployment and optional webhook environment variables. Confirm actual production configuration before enabling usage limits, email, or billing.

## Phase 0 — Repository audit

**Status: Complete.** The repository was inspected before feature implementation. The architecture snapshot above reflects the current code. The initial audit identified the need to secure arbitrary URL fetches, validate image responses, explain metadata findings, preserve the existing creator, and defer accounts, quotas, billing, and monitoring until infrastructure and costs are understood.

## Phase 1 — Make the inspector dependable

**Status: Complete.**

- [x] Accept and normalize public HTTP/HTTPS URLs; reject unsupported or malformed inputs.
- [x] Validate destinations and redirect targets; apply request timeouts and response-size limits.
- [x] Report the final URL and useful errors without exposing transport internals.
- [x] Extract Open Graph, X/Twitter, standard title/description, and canonical metadata.
- [x] Detect missing, empty, duplicate, malformed, conflicting, and fallback metadata where supported.
- [x] Validate social images with bounded fetches, content type, file bytes, dimensions, aspect ratio, and HTTPS status where feasible.
- [x] Explain findings with evidence, severity, recommendations, and score impact.
- [x] Add tests for valid/missing metadata, duplicates, image validation, URL safety, redirects, and bounded fetches.

## Phase 2 — Actionable fixes

**Status: Complete.**

- [x] Prefill only from detected or verified page content; distinguish detected, suggested, edited, and missing values.
- [x] Never invent a canonical URL, image URL, title, or description as a detected fact.
- [x] Allow editing and resetting values.
- [x] Generate individual and combined metadata snippets with copy feedback and URL validation.
- [x] Provide tested examples for Next.js App Router and plain HTML only.
- [x] Reinspect the same page and compare metadata, health score, and issue changes.

## Phase 3 — Integrate and polish Image Studio

**Status: Implemented; browser verification pending.**

- [x] Preserve the browser-side image generator; downloads target 1200 × 630 PNG.
- [x] Add a small template set and selectable brand color palettes.
- [x] Allow editing title, description, brand, and a local PNG/JPEG/WebP logo.
- [x] Fit long text and handle blank values and unusual text without letting the canvas overflow.
- [x] Provide download progress and failure feedback.
- [x] Explain that downloads are local and do not upload or host the image.
- [x] Explain the image must be published at a publicly accessible HTTPS URL before use as `og:image`.
- [x] From missing/invalid image findings, offer an explicit link to Image Studio with detected content prefilled. Do not replace the existing image automatically.
- [x] Accept the final published HTTPS URL and generate updated metadata.
- [x] Fix smooth scrolling by enabling Lenis `autoRaf`, loading its recommended stylesheet, and removing global touch-action restrictions.
- [x] Stop caching Next.js chunks in the service worker; bump the cache version and unregister/clear the app worker in development.
- [ ] Hard-refresh the already-open browser tab once so its existing service-worker cache is bypassed/retired.
- [ ] In a browser, confirm page finger scrolling on mobile, wheel smoothing, preview swipe behavior, logo preview, and a downloaded PNG's dimensions/content.
- [ ] Browser-level automated visual/download tests remain unavailable because the repository has no browser test framework.

**Phase 3 files to review:** `components/OgImageMaker.tsx`, `components/MotionEffects.tsx`, `components/PwaRegister.tsx`, `public/sw.js`, `app/globals.css`, `components/HealthScoreCard.tsx`, and `app/create/page.tsx`.

## Phase 4 — Authentication and plan entitlements

**Status: Implemented; waiting for interactive browser-flow verification.**

**Goal:** Support anonymous visitors, registered free users, and paid users without coupling authentication to business rules.

- [x] Use Clerk with the Next.js 16 `proxy.ts` integration and current Clerk `<Show>` controls.
- [x] Add sign-up, sign-in, and sign-out controls; protect `/account` on the server and preserve the requested return path.
- [x] Use Clerk's stable user ID for authenticated account lookup.
- [x] Keep Clerk authentication separate from the plan entitlement resolver.
- [x] Resolve Anonymous, Free, and Pro in one server-side capability map. Only Clerk `privateMetadata.ogInspectorPlan` may assign Pro; browser metadata is ignored.
- [x] Add an account page showing plan, profile, and security controls.
- [x] State plainly that usage totals, quota resets, and paid upgrades are not configured; do not display fabricated values.
- [x] Keep public inspection and Image Studio available when Clerk keys are absent; protected account/sign-in pages show a setup notice.
- [x] Add `.env.example` with the two required variable names and keep `.env.local` private.
- [x] Update privacy, terms, and cookie disclosures for Clerk account/session processing.
- [x] Add tests for default Free, Anonymous access, and server-only Pro resolution.
- [x] Add `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` to the ignored `.env.local` and restart Next.
- [x] Smoke-check `/sign-in` and `/sign-up` return 200 and that a signed-out request to `/account` redirects to sign-in.
- [x] User confirmed the interactive sign-in/account flow works during real-user testing; report any issues found in future testing.
- [ ] Review allowed sign-in methods and redirect URLs in the Clerk Dashboard before production.

**Decision recorded:** Clerk is the identity provider. Clerk private metadata is the initial server-managed plan source; no separate database is needed for Phase 4. To mark an account Pro for an internal/manual grant, set that user's Clerk **private metadata** to `{"ogInspectorPlan":"pro"}`. Never put this value in public or unsafe metadata. Usage counters, atomic quotas, reset periods, and any database choice remain Phase 5 decisions. No paid plan or pricing is active.

## Phase 5 — Usage limits and abuse protection

**Goal:** Apply server-enforced limits to expensive or abuse-prone features.

**Status: Implemented behind an explicit disabled-by-default gate; live Redis verification required before activation.**

**Current findings:** Both public URL-fetch routes use `lib/safe-fetch.ts`, which normalizes HTTP(S), rejects non-public DNS results, pins requests to validated addresses, revalidates redirects, applies timeouts, and caps response bytes. User-uploaded logos stay in the browser and are not fetched by the server. The deployment is Vercel and usage state is stored in Upstash Redis. Anonymous identifiers use Vercel's `ipAddress()` helper (the trusted `x-real-ip` header Vercel overwrites); arbitrary forwarded headers are never parsed. Identifiers are HMAC-SHA256 keys, not raw IP addresses or Clerk IDs. Redis counters expire at their reset boundary.

**Quota behavior:** Daily inspection limits use a UTC calendar day and reset at 00:00 UTC. A structurally valid HTTP(S) inspection request consumes one attempt immediately before outbound DNS/fetch work; downstream upstream failures still consume it. Limits are 7/day anonymous, 30/day Free, and 100/day Pro, with Pro derived only from Clerk private metadata. Image preview attempts use an exact rolling 60-minute sorted-set window, limited to 30 accepted origin requests per visitor/account. Successful public preview responses are cached at the Vercel CDN and browser for one hour; a cache hit does not invoke the route and therefore consumes no preview attempt. Failed previews are not cached and do consume an attempt once URL syntax is valid.

The `OG_USAGE_LIMITS_ENABLED` feature flag defaults to `false`. Keep it off until the Upstash credentials are configured and live Redis atomicity, reset-boundary, cache-hit, and fail-closed behavior have been integration-tested. Redis errors or missing trusted IP information return `503`; quotas never silently fail open.

- [x] Confirm Vercel and Upstash Redis as the deployment and atomic storage choices.
- [x] Set starter limits: anonymous 7/day, Free 30/day, Pro 100/day, and previews 30/hour.
- [x] Document UTC calendar-day resets and exact rolling 60-minute preview windows.
- [x] Use Vercel `ipAddress()`; do not parse caller-controlled forwarded headers.
- [x] Keep the existing SSRF protections intact and consume quota before outbound fetching.
- [x] Add structured 429 limit responses and fail-closed 503 responses for quota infrastructure failures.
- [x] Cache successful public previews at Vercel's CDN and browser for one hour; cache hits do not execute the quota check.
- [x] Add `OG_USAGE_LIMITS_ENABLED=false` as the default. Do not add `true` to local or production environment until the integration checks below pass.
- [x] Add policy tests for plan caps, UTC reset boundaries, retry-after values, response shape, configuration overrides, and preview cache headers.
- [ ] Configure Upstash credentials and a 32-byte HMAC secret in local and Vercel environments without exposing them.
- [ ] Integration-test concurrent Redis increments, exact rolling-window expiry, UTC daily reset, exhausted-limit behavior, and Redis outage behavior.
- [ ] Verify repeated cached preview requests do not reach the function or consume quota on Vercel.
- [ ] Activate `OG_USAGE_LIMITS_ENABLED=true` only after all tests above pass.

**Validation record (2026-12-01):** `bun test` — 28 passed (86 assertions); `bun run typecheck` — passed; `bun run lint` — passed; `bun run build` — passed. These are policy/unit and build checks only. Upstash credentials are not present in `.env.local`, so live Redis concurrency/reset/outage tests and a Vercel deployed cache-hit check are still pending. The feature flag remains absent (therefore off). The Clerk interactive browser sign-in check remains a separate Phase 4 item and has not been completed.

- [ ] Confirm trusted proxy/IP configuration for the actual host; never trust arbitrary client IP headers.
- [ ] Enforce anonymous limits using server-verified IPs and hashed identifiers where feasible.
- [ ] Set a documented retention period and account for shared networks and changing addresses.
- [ ] Enforce signed-in quotas by authenticated user ID.
- [ ] Make quota checks and deductions atomic; handle retries and concurrent requests safely.
- [ ] Return structured limit errors and prevent repeated retries after a hard limit.
- [x] Apply SSRF, redirect, timeout, protocol, and size controls to server-side page and social-image fetching. Local logo uploads remain client-side and are not fetched by the server.
- [ ] Add basic rate limiting and abuse monitoring without permanent bans based on one suspicious request.
- [ ] Configure limits centrally and review infrastructure cost before enabling them.

## Phase 6 — Sitemap and multi-page scanning

**Goal:** Inspect a bounded list of pages without creating a general-purpose crawler.

**Status: Implemented; automated validation passed; live quota integration pending.**

**Decision recorded:** Sitemap discovery consumes one daily inspection; each scanned page consumes one more through `/api/scrape`. The scan selection is capped at the remaining daily inspections after discovery and 100 pages. Sitemap documents are limited to three same-origin files, 1 MB each, with a maximum of 2,000 discovered pages. Only URLs on the entered site's exact origin are eligible. Scans are sequential and use the existing safe `/api/scrape` endpoint, preserving its SSRF checks and per-page quota enforcement. The feature requires `OG_USAGE_LIMITS_ENABLED=true` and returns an availability message while Phase 5 enforcement is off.

- [x] Accept a direct sitemap URL or discover one through same-origin `robots.txt` and `/sitemap.xml` fallback.
- [x] Parse sitemap URL sets and bounded sitemap indexes; deduplicate normalized page URLs and skip cross-origin entries.
- [x] Show the discovered count before page scanning; explain the one-inspection discovery cost.
- [x] Let users select a scan size limited by current daily quota and a 100-page hard cap.
- [x] Scan sequentially through the existing inspector endpoint and show per-page progress with a stop control.
- [x] Track success, failure, skipped, and quota-stopped rows without aborting on an ordinary page failure.
- [x] Show title, description, OG image status, and inspection status per page.
- [x] Add filters for missing images/titles, metadata issues, and failed/skipped pages.
- [x] Export scan results as CSV.
- [x] Reuse URL safety, protocol, redirect, DNS pinning, timeout, response-size, and daily quota controls. Do not add general crawling, ranking, backlinks, or keyword features.
- [x] Run automated validation and confirm `/api/sitemap/discover` fails closed when Phase 5 is disabled.
- [ ] With Upstash credentials configured, verify discovery and page scans consume the documented quota and enforce selected plan caps.

**Validation record (2026-12-01):** `bun test` — 33 passed (97 assertions); `bun run typecheck` — passed; `bun run lint` — passed; isolated `bun run build` — passed and includes `/scan` and `/api/sitemap/discover`. Local HTTP smoke check returned the expected `503 usage_limits_required` while the Phase 5 flag is off. Live discovery and scan execution remain unavailable until Upstash credentials are configured and Phase 5 integration checks pass.

## Phase 7 — Monitoring and alerts

**Goal:** Provide bounded recurring checks after storage and scheduling infrastructure exists.

- [ ] Allow users to add, pause, and remove monitored URLs.
- [ ] Offer only supported check frequencies and enforce plan limits.
- [ ] Show latest status and compare the latest result with the previous result.
- [ ] Detect missing/changed title, description, image, canonical, `og:url`, and inspection failures.
- [ ] Use an existing notification channel only after reviewing costs and configuration.
- [ ] Send only meaningful, non-duplicate change alerts and allow preference controls.
- [ ] Use bounded scheduled concurrency, careful retries, and configurable retention.
- [ ] Describe monitoring as periodic, never real-time.

**Approval/decision gate:** Confirm scheduler/hosting mechanism, notification provider, frequency options, storage, and retention before implementation.

## Phase 8 — Hosted dynamic OG image API

**Goal:** Later, provide a hosted URL that returns a generated PNG. Do not begin until Image Studio, entitlements, and abuse controls are stable.

- [ ] Confirm route and parameters against the existing architecture.
- [ ] Return valid PNG bytes and correct content/cache headers.
- [ ] Validate and constrain every parameter; use a small polished template set.
- [ ] Ensure deterministic output and caching for identical inputs.
- [ ] Add plan enforcement and abuse protection before public exposure.
- [ ] Add a playground backed by the real API and copyable integration examples.
- [ ] Measure render time, request volume, bandwidth, errors, and costs.
- [ ] If external assets are fetched, apply the same SSRF, size, and timeout protections.
- [ ] Do not promise unlimited usage.

## Phase 9 — Paid subscriptions

**Status: Approval required before implementation.** Start only after entitlements work correctly.

- [ ] Compare payment providers and confirm country, business-registration, and settlement eligibility.
- [ ] Agree on pricing and plan behavior before coding; do not silently change pricing or limits.
- [ ] Create checkout sessions on the server and verify payment webhooks.
- [ ] Store subscription state in the application's database and grant access only after verified payment.
- [ ] Handle cancellation, renewal failure, expiration, and webhook retries idempotently.
- [ ] Keep provider-specific logic replaceable and display plan/billing status clearly.

## Phase 10 — Reports, API, and developer workflow

**Goal:** Consider these only after core reliability and entitlements are established.

- [ ] Evaluate shareable reports with expiration and privacy controls.
- [ ] If adding API keys, store hashed secrets, show a secret once, and support revocation.
- [ ] Add JSON inspection, per-key usage tracking, and quotas only when their security model is ready.
- [ ] Consider CLI, GitHub Actions, completion webhooks, and agency workspaces based on user demand.
- [ ] Never expose private reports or API secrets in public URLs.

## Phase 11 — Quality, accessibility, and release readiness

**Goal:** Complete this checklist before public launch and repeat after material changes.

### Product and accessibility

- [ ] Verify primary actions have loading, success, and error states.
- [ ] Verify empty states explain the next action.
- [ ] Test desktop and mobile layouts, keyboard navigation, focus visibility, labels, and contrast.
- [ ] Test reduced-motion behavior and smooth/touch scroll without preventing native browser gestures.
- [ ] Verify copy/download feedback and avoid color-only status communication.
- [ ] Check social previews are clearly labeled as approximations.

### Reliability and operations

- [ ] Handle network failures gracefully; prevent duplicate submissions and unbounded retries.
- [ ] Log operational errors without secrets or unnecessary user data.
- [ ] Add appropriate operational monitoring and document environment variables/deployment steps.
- [ ] Confirm rate limits, storage retention, and trusted proxy configuration.

### Security and testing

- [ ] Test URL parsing, redirects, DNS pinning, SSRF protection, timeouts, and response-size limits.
- [ ] Add unit/integration coverage for parsing, image validation, entitlements, quotas, and billing if those features exist.
- [ ] Add browser end-to-end tests for inspection, image generation/download, authentication, and usage limits as applicable.
- [ ] Run lint, typecheck, tests, production build, and smoke tests without sharing a build directory with a running dev server.

### Release

- [ ] Confirm production environment variables and final HTTPS canonical domain.
- [ ] Verify sitemap, robots, manifest, service worker update behavior, offline fallback, and public assets.
- [ ] Confirm privacy and data-retention disclosures match actual behavior.
- [ ] Confirm configured webhook/payment endpoints and failure handling.
- [ ] Record known limitations and post-launch monitoring plan.

## Working agreement for future updates

- This guide is the editable scope and progress record. If a requirement changes, update this file before or alongside code changes.
- Implement one phase per approval. Do not combine later phases as a convenience.
- For each completed phase, update the progress board and record code areas changed, commands run, results, limitations, and any approval gates.
- Do not add a dependency or external service unless the phase requires it and its cost/security implications are understood.
- If repository reality conflicts with this guide, record the conflict and propose the smallest safe change here before expanding scope.
