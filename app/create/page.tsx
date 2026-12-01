import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandGlyph } from "@/components/BrandIcons";
import { OgImageMaker } from "@/components/OgImageMaker";
import { ThemeToggle } from "@/components/SitePreferences";
import { AuthNavigation } from "@/components/AuthNavigation";

export const metadata = {
  title: "Create an OG Image",
  description: "Design and download a polished Open Graph image for your next link.",
};

export default async function CreatePage({ searchParams }: { searchParams: Promise<{ title?: string | string[]; description?: string | string[]; brand?: string | string[] }> }) {
  const params = await searchParams;
  const value = (item: string | string[] | undefined, max: number) => (Array.isArray(item) ? item[0] : item ?? "").slice(0, max);
  const initialTitle = value(params.title, 90);
  const initialDescription = value(params.description, 120);
  const initialBrand = value(params.brand, 48);
  return <main className="create-page">
    <header className="site-header create-header">
      <Link className="brand" href="/"><BrandGlyph size={32} /><span>OG Inspector<span className="brand-period">.</span></span></Link>
      <div className="header-actions"><Link className="header-link" href="/"><ArrowLeft size={15} /> Back to inspector</Link><AuthNavigation /><ThemeToggle /></div>
    </header>
    <section className="create-intro" data-gsap-reveal>
      <p className="eyebrow"><span className="eyebrow-dot" /> THE SOCIAL IMAGE STUDIO</p>
      <h1>A little canvas.<br /><em>A lot of character.</em></h1>
      <p>Give your next share a look people remember. Shape your story, choose its color, and see every detail come together live.</p>
    </section>
    <section className="maker-shell" data-gsap-reveal><OgImageMaker key={`${initialTitle}|${initialDescription}|${initialBrand}`} initialTitle={initialTitle} initialDescription={initialDescription} initialBrand={initialBrand} /></section>
    <footer className="site-footer create-footer"><Link className="brand" href="/"><BrandGlyph size={28} /><span>OG Inspector<span className="brand-period">.</span></span></Link><div className="footer-links"><span>Designed in your browser. Ready for anywhere.</span><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><Link href="/contact">Contact</Link></div></footer>
  </main>;
}
