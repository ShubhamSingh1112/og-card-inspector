import Link from "next/link";
import { ArrowDown, ArrowRight, Check, ChevronDown, ShieldCheck } from "lucide-react";
import { InspectorApp } from "@/components/InspectorApp";
import { CookieSettingsButton, ThemeToggle } from "@/components/SitePreferences";
import { BrandGlyph, PreviewGlyph, ScanGlyph, SparkleGlyph, RefreshPreviewGlyph } from "@/components/BrandIcons";
import { ImmersiveProofRail, ImmersiveWorkflow } from "@/components/ImmersiveSections";
import { AuthNavigation } from "@/components/AuthNavigation";

const checks = [
  "Open Graph and X card tags",
  "Title and description quality",
  "Image availability and dimensions",
  "Canonical URL and favicon",
];

const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "OG Card Inspector",
  description:
    "Preview social cards and audit Open Graph metadata for your website, for free.",
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Any",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export default function Home() {
  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <header className="site-header">
        <Link className="brand" href="/" aria-label="OG Inspector home">
          <BrandGlyph size={32} />
          <span>OG Inspector<span className="brand-period">.</span></span>
        </Link>
        <div className="header-actions">
          <Link className="header-link" href="/scan"><ScanGlyph size={17} /> Scan a sitemap</Link>
          <Link className="header-link" href="/create"><PreviewGlyph size={17} /> Create an image</Link>
          <a className="header-link" href="#how-it-works">How it works <ArrowDown size={15} /></a>
          <AuthNavigation />
          <ThemeToggle />
        </div>
      </header>

      <section className="hero" data-gsap-reveal>
        <div className="eyebrow"><span className="eyebrow-dot" /> YOUR LINK, OUT IN THE WORLD</div>
        <h1>Make your first<br /><em>impression count.</em></h1>
        <p className="hero-copy">
          See how your pages show up across the internet. Then make a social image worth stopping for.
        </p>
        <InspectorApp />
        <div className="trust-line"><ShieldCheck size={15} /> Free to use <span>·</span> No account needed <span>·</span> Results in seconds</div>
      </section>

      <ImmersiveProofRail />

      <ImmersiveWorkflow />

      <section className="creator-teaser" data-gsap-reveal>
        <div className="creator-teaser-copy"><p className="eyebrow">A BETTER WAY TO SHOW UP</p><h2>Great links deserve<br /><em>great artwork.</em></h2><p>Turn a title and a thought into a polished 1200 × 630 social card. Pick a mood, make it yours, and download it ready to share.</p><Link className="creator-link" href="/create">Create your OG image <ArrowRight size={17} /></Link></div>
        <div className="teaser-art" aria-label="Social image preview illustration"><span className="teaser-chip"><SparkleGlyph size={16} /> YOUR NEXT BIG IDEA</span><strong>Small screen.<br /><em>Big feeling.</em></strong><span className="teaser-domain">yourbrand.com <i>↗</i></span><div className="teaser-star">✳</div></div>
      </section>

      <section className="value-section" id="how-it-works" data-gsap-reveal>
        <div className="section-intro">
          <p className="eyebrow">A BETTER FIRST IMPRESSION</p>
          <h2>One link. Every preview.<br /><em>Nothing left to guess.</em></h2>
          <p>Social platforms read metadata differently. OG Inspector shows you what they can see, and flags what could be better.</p>
        </div>
        <div className="feature-grid">
          <article className="feature-card">
            <span className="feature-icon feature-icon-preview"><PreviewGlyph size={47} /></span>
            <h3>See it before you share it</h3>
            <p>Preview your link on X, LinkedIn, Discord, and Slack in one place.</p>
          </article>
          <article className="feature-card">
            <span className="feature-icon feature-icon-scan"><ScanGlyph size={47} /></span>
            <h3>Find what search engines miss</h3>
            <p>Check titles, descriptions, canonical URLs, and the details behind your social cards.</p>
          </article>
          <article className="feature-card">
            <span className="feature-icon feature-icon-score"><SparkleGlyph size={47} /></span>
            <h3>Know what to fix next</h3>
            <p>Get a clear health score and practical recommendations, not just a pile of tags.</p>
          </article>
          <article className="feature-card">
            <span className="feature-icon feature-icon-refresh"><RefreshPreviewGlyph size={47} /></span>
            <h3>Refresh stale previews</h3>
            <p>Open official platform inspectors and create a cache-busted test URL.</p>
          </article>
        </div>
      </section>

      <section className="checks-section" data-gsap-reveal>
        <div>
          <p className="eyebrow">THE ESSENTIALS, CHECKED</p>
          <h2>Small details.<br /><em>Big difference.</em></h2>
        </div>
        <ul className="check-list">
          {checks.map((check) => <li key={check}><Check size={17} />{check}</li>)}
        </ul>
      </section>

      <section className="faq-section" data-gsap-reveal>
        <p className="eyebrow">GOOD TO KNOW</p>
        <h2>Frequently asked <em>questions.</em></h2>
        <div className="faq-list">
          <details className="faq-item">
            <summary><span>What does this tool check?</span><ChevronDown size={19} /></summary>
            <p>It fetches a public page and reviews its Open Graph, X card, title, description, image, canonical URL, and favicon metadata.</p>
          </details>
          <details className="faq-item">
            <summary><span>Does this guarantee a perfect preview?</span><ChevronDown size={19} /></summary>
            <p>No. Platforms can cache previews, apply their own rules, and render differently. Use the preview as a guide and confirm with each platform’s inspector.</p>
          </details>
          <details className="faq-item">
            <summary><span>Is my page stored?</span><ChevronDown size={19} /></summary>
            <p>Inspection results are held in your browser for the current session. No account is needed to use the checker.</p>
          </details>
          <details className="faq-item">
            <summary><span>How do I improve my social cards?</span><ChevronDown size={19} /></summary>
            <p>Add descriptive Open Graph title, description, and image tags to your page. A 1200 × 630 image is a strong general-purpose starting point.</p>
          </details>
        </div>
      </section>

      <footer className="site-footer">
        <Link className="brand" href="/" aria-label="OG Inspector home"><BrandGlyph size={32} /><span>OG Inspector<span className="brand-period">.</span></span></Link>
        <div className="footer-links">
          <span>Clear previews. Better first impressions.</span>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/cookies">Cookies</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/scan">Sitemap scanner</Link>
          <CookieSettingsButton />
        </div>
      </footer>
    </main>
  );
}
