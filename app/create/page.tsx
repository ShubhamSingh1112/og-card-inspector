import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandGlyph } from "@/components/BrandIcons";
import { OgImageMaker } from "@/components/OgImageMaker";
import { ThemeToggle } from "@/components/SitePreferences";

export const metadata = {
  title: "Create an OG Image",
  description: "Design and download a polished Open Graph image for your next link.",
};

export default function CreatePage() {
  return <main className="create-page">
    <header className="site-header create-header">
      <Link className="brand" href="/"><BrandGlyph size={32} /><span>OG Inspector<span className="brand-period">.</span></span></Link>
      <div className="header-actions"><Link className="header-link" href="/"><ArrowLeft size={15} /> Back to inspector</Link><ThemeToggle /></div>
    </header>
    <section className="create-intro" data-gsap-reveal>
      <p className="eyebrow"><span className="eyebrow-dot" /> THE SOCIAL IMAGE STUDIO</p>
      <h1>A little canvas.<br /><em>A lot of character.</em></h1>
      <p>Give your next share a look people remember. Shape your story, choose its color, and see every detail come together live.</p>
    </section>
    <section className="maker-shell" data-gsap-reveal><OgImageMaker /></section>
    <footer className="site-footer create-footer"><Link className="brand" href="/"><BrandGlyph size={28} /><span>OG Inspector<span className="brand-period">.</span></span></Link><div className="footer-links"><span>Designed in your browser. Ready for anywhere.</span><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><Link href="/contact">Contact</Link></div></footer>
  </main>;
}
