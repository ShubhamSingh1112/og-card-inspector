import Link from "next/link";
import { BrandGlyph } from "@/components/BrandIcons";
import { AuthNavigation } from "@/components/AuthNavigation";

export const metadata = { title: "Terms and Conditions", description: "Terms for using OG Inspector and its social image tools." };

export default function TermsPage() {
  return <main className="policy-page"><header className="site-header policy-header"><Link className="brand" href="/"><BrandGlyph size={32} /><span>OG Inspector<span className="brand-period">.</span></span></Link><div className="header-actions"><Link className="header-link" href="/">Back to the studio ↗</Link><AuthNavigation /></div></header>
    <article className="policy-content"><p className="eyebrow">A FEW THINGS TO KNOW</p><h1>Terms &amp; <em>conditions.</em></h1><p className="policy-lead">Last updated: December 1, 2026</p>
      <section><h2>Using the service</h2><p>OG Inspector provides tools to preview public page metadata and create social images. You may use the service for lawful personal or business purposes. You are responsible for the URLs, text, and other content you submit.</p></section>
      <section><h2>Accounts and plans</h2><p>You may use public inspection and image creation without an account. Account sign-in is provided by Clerk and is subject to its service terms. When enabled, starter usage limits are 7 inspections per UTC day for anonymous visitors, 30 per UTC day for Free accounts, 100 per UTC day for manually granted Pro accounts, and 30 uncached image previews in a rolling 60-minute window per visitor or account. Sitemap discovery uses one daily inspection and each scanned page uses one more. Paid subscriptions are not available. Do not attempt to bypass access controls or use another person’s account.</p></section>
      <section><h2>Your content and image exports</h2><p>You retain rights to content you provide. You are responsible for having permission to use any names, marks, and materials you include. Images are generated in your browser and are provided as-is; check the exported image before publishing it.</p></section>
      <section><h2>Respectful use</h2><p>Do not use the service to violate another person’s rights, probe pages without authorization, disrupt the service, or upload harmful content. Inspection is intended for publicly accessible pages and may be limited to protect the service.</p></section>
      <section><h2>Availability and accuracy</h2><p>Previews are estimates. Social platforms can cache content or apply their own rendering rules. We may update, suspend, or discontinue features, and we cannot guarantee uninterrupted availability or that every metadata result is complete.</p></section>
      <section><h2>Disclaimer and liability</h2><p>The service is provided without warranties to the extent permitted by law. To the extent permitted by law, OG Inspector is not liable for indirect or consequential loss arising from use of the service. These terms do not limit rights that cannot legally be limited.</p></section>
      <section><h2>Changes and contact</h2><p>We may update these terms as the service changes. Continued use after an update means the revised terms apply. For questions, use our <Link href="/contact">contact form</Link>.</p></section>
      <p className="policy-back"><Link href="/">← Back to OG Inspector</Link></p>
    </article>
  </main>;
}
