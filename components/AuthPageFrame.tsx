import Link from "next/link";
import type { ReactNode } from "react";
import { BrandGlyph } from "@/components/BrandIcons";
import { ThemeToggle } from "@/components/SitePreferences";

export function AuthPageFrame({ children, eyebrow, title, description }: { children: ReactNode; eyebrow: string; title: string; description: string }) {
  return (
    <main className="auth-page">
      <header className="site-header auth-header">
        <Link className="brand" href="/"><BrandGlyph size={32} /><span>OG Inspector<span className="brand-period">.</span></span></Link>
        <div className="header-actions"><Link className="header-link" href="/">Back to inspector</Link><ThemeToggle /></div>
      </header>
      <section className="auth-content">
        <p className="eyebrow"><span className="eyebrow-dot" /> {eyebrow}</p>
        <h1>{title}</h1>
        <p className="auth-description">{description}</p>
        {children}
      </section>
      <footer className="auth-footer"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/contact">Contact</Link></footer>
    </main>
  );
}

export function AuthSetupNotice() {
  return <div className="auth-setup-notice" role="status">
    <strong>Sign-in is not connected yet.</strong>
    <p>Add <code>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and <code>CLERK_SECRET_KEY</code> to your local <code>.env.local</code>, then restart the development server.</p>
  </div>;
}
