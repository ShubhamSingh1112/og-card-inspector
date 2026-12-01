import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ScanLine } from "lucide-react";
import { AuthNavigation } from "@/components/AuthNavigation";
import { SitemapScanner } from "@/components/SitemapScanner";
import { ThemeToggle } from "@/components/SitePreferences";
import { BrandGlyph } from "@/components/BrandIcons";

export const metadata: Metadata = {
  title: "Sitemap Scanner | OG Card Inspector",
  description: "Scan a bounded set of pages from your sitemap and find missing or invalid social metadata.",
  robots: { index: false, follow: false },
};

export default function SitemapScanPage() {
  return (
    <main className="sitemap-page">
      <header className="site-header sitemap-header">
        <Link className="brand" href="/" aria-label="OG Inspector home"><BrandGlyph size={32} /><span>OG Inspector<span className="brand-period">.</span></span></Link>
        <div className="header-actions"><Link className="header-link" href="/"><ArrowLeft size={15} /> Back to inspector</Link><AuthNavigation /><ThemeToggle /></div>
      </header>

      <section className="sitemap-hero">
        <p className="eyebrow"><ScanLine size={15} /> BOUNDED MULTI-PAGE AUDIT</p>
        <h1>Every page.<br /><em>One clear scan.</em></h1>
        <p className="sitemap-hero-copy">Find a sitemap, choose the pages that matter, and compare their sharing metadata in one focused report.</p>
      </section>

      <section className="sitemap-tool-section" aria-label="Sitemap scanner">
        <SitemapScanner />
      </section>

      <footer className="site-footer sitemap-footer">
        <Link className="brand" href="/" aria-label="OG Inspector home"><BrandGlyph size={32} /><span>OG Inspector<span className="brand-period">.</span></span></Link>
        <div className="footer-links"><span>One safe, bounded scan at a time.</span><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><Link href="/">Inspector</Link></div>
      </footer>
    </main>
  );
}
