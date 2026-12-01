# OG Card Inspector

A lightweight website for previewing social link cards and auditing the metadata behind them. The homepage is server-rendered for search engines; only the interactive inspector is sent as a client component.

## Features

- Preview link cards for X, LinkedIn, Discord, and Slack.
- Create and download original 1200 × 630 Open Graph images in the browser.
- Audit Open Graph and X tags, titles, descriptions, images, canonical URLs, and favicons.
- Discover same-host sitemap URLs and scan a bounded page selection with progress, issue filters, and CSV export.
- Resolve and pin public destinations, validate redirect targets, and bound HTML and image response sizes during inspection.
- Copy detected social tags and open platform cache inspectors.
- Responsive off-white, ink, and red interface with a system serif display face and system sans-serif body face.
- PWA manifest, install icons, service worker, and an offline fallback page.
- `robots.txt`, `sitemap.xml`, canonical metadata, Open Graph/Twitter metadata, and a generated social sharing image.
- Optional email updates through a configured webhook. Signups are not accepted until a webhook is configured.
- Terms, privacy, cookie, and contact pages. Contact delivery requires a configured webhook.
- Lenis touch-aware scrolling, GSAP scroll reveals, and CSS interaction transitions with reduced-motion support.

## Local development

Requirement: Bun 1.2 or newer.

```bash
bun install
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

To enable accounts, copy `.env.example` to `.env.local` and add a Clerk publishable key and server secret key. Restart the development server after adding keys. Without both keys, public inspection and image creation remain available while sign-in, sign-up, and account routes show a setup message.

Usage limits use Upstash Redis for shared atomic counters and Vercel's trusted client IP helper for anonymous visitors. Configure `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and a random `OG_USAGE_LIMITS_HASH_SECRET` of at least 32 bytes in `.env.local` and Vercel. The starter policy is 7 anonymous inspections per UTC day, 30 Free and 100 manually granted Pro inspections per UTC day, and 30 image preview origin renders per rolling 60 minutes. Successful public previews are cached in the Vercel CDN and browser for one hour; cache hits do not consume preview quota. Redis identifiers are HMAC-protected and quota keys expire at the daily/hourly reset. Keep `OG_USAGE_LIMITS_ENABLED=false` until Redis integration and Vercel cache tests pass; set it to `true` only after verification. Override the caps with the `OG_LIMIT_*` variables in `.env.example`.

Sitemap discovery and page scans require `OG_USAGE_LIMITS_ENABLED=true`. Discovery consumes one daily inspection, and each selected page consumes one additional inspection. Discovery only reads up to three same-origin sitemap documents (1 MB each), returns up to 2,000 page URLs, and skips URLs on other origins. Page scans run sequentially through the same SSRF-protected inspector.

Run the production checks locally:

```bash
bun run lint
bun run typecheck
bun test
bun run build
bun run start
```

## Deploying to Vercel

1. Push the project to a Git provider and import it into Vercel.
2. Keep `bun.lock` in the project so Vercel detects Bun for dependency installation; confirm the selected Bun version is supported by your deployment configuration.
3. Add `NEXT_PUBLIC_SITE_URL` with the final public origin, for example `https://your-domain.com`. This is used for canonical metadata and the sitemap.
4. If the email updates form should be live, set `WAITLIST_WEBHOOK_URL` to an HTTPS endpoint that accepts a JSON `POST` with `email`, `source`, and `date` fields. Confirm that endpoint stores consent and handles unsubscribe requests appropriately.
5. If the contact form should deliver messages, set `CONTACT_WEBHOOK_URL` to an HTTPS endpoint that accepts a JSON `POST` with `name`, `email`, `subject`, `message`, `source`, and `date` fields.
6. Add the custom domain in Vercel and configure the DNS records it provides.
7. Deploy, then verify the production URL, `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, and `/sw.js`. Test a public URL inspection and install/offline behavior on a supported browser.
8. Work through [SEO_CHECKLIST.md](./SEO_CHECKLIST.md) before and after launch.

`NEXT_PUBLIC_SITE_URL` is optional for local development. Vercel's deployment URL is used as a fallback, but configure the final canonical domain before production. Without a configured `WAITLIST_WEBHOOK_URL`, signups return a clear service-unavailable message rather than pretending an email was saved.

Without a configured `CONTACT_WEBHOOK_URL`, the contact form displays a clear service-unavailable message and does not claim that a message was sent. OG image exports are generated entirely in the browser and are not uploaded.

The package scripts explicitly use Bun to run Next.js, ESLint, and TypeScript. Install dependencies with Bun so `bun.lock` is the authoritative lockfile.

## Before opening to public traffic

- Add rate limiting or an equivalent abuse control before allowing public traffic; URL, DNS, redirect, timeout, and body-size checks are applied to inspection and preview fetches.
- Confirm the deployment's request limits and costs for the scraping route.
- Connect and test the email and contact form webhooks, or disable those forms.
- Set the final canonical origin and custom-domain DNS.
- Review the privacy notice and consent language if you enable email collection or analytics.
