import Link from "next/link";
import { BrandGlyph } from "@/components/BrandIcons";
import { ContactForm } from "@/components/ContactForm";
import { ThemeToggle } from "@/components/SitePreferences";
import { AuthNavigation } from "@/components/AuthNavigation";

export const metadata = { title: "Contact Us", description: "Send a note to the OG Inspector team." };

export default function ContactPage() {
  return <main className="policy-page"><header className="site-header policy-header"><Link className="brand" href="/"><BrandGlyph size={32} /><span>OG Inspector<span className="brand-period">.</span></span></Link><div className="header-actions"><Link className="header-link" href="/">Back to the studio ↗</Link><AuthNavigation /><ThemeToggle /></div></header>
    <section className="contact-layout"><div className="contact-intro"><p className="eyebrow">WE’RE LISTENING</p><h1>Say <em>hello.</em></h1><p>Found a rough edge, have an idea, or just want to talk social cards? Send a note. We’ll get back to you as soon as we can.</p><div className="contact-note"><span>✳</span><p>Every thoughtful note helps us make this little studio better.</p></div></div><ContactForm /></section>
    <footer className="site-footer create-footer"><Link className="brand" href="/"><BrandGlyph size={28} /><span>OG Inspector<span className="brand-period">.</span></span></Link><div className="footer-links"><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><Link href="/cookies">Cookies</Link></div></footer>
  </main>;
}
