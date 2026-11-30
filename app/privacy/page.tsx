import Link from "next/link";
import { BrandGlyph } from "@/components/BrandIcons";

export const metadata = { title: "Privacy Policy", description: "How OG Inspector handles inspection data, image creation, and contact messages." };

export default function PrivacyPage() {
  return <main className="policy-page"><header className="site-header policy-header"><Link className="brand" href="/"><BrandGlyph size={32} /><span>OG Inspector<span className="brand-period">.</span></span></Link><Link className="header-link" href="/">Back to the studio ↗</Link></header>
    <article className="policy-content"><p className="eyebrow">YOUR DATA, IN PLAIN LANGUAGE</p><h1>Privacy <em>policy.</em></h1><p className="policy-lead">Last updated: November 29, 2026</p>
      <section><h2>Information you provide</h2><p>When you inspect a URL, the URL is sent to our server to fetch publicly available page metadata and check the page’s social image URLs. Social images shown in previews are fetched through our server with size and destination checks; your browser does not contact those image hosts directly. Inspection results are shown to you and are not saved to an account. When you create an OG image, its text and design are processed in your browser and are not uploaded by the image maker.</p></section>
      <section><h2>Contact messages</h2><p>If you send a message through the contact form, we send the details to our configured contact handler so we can respond. Please do not include passwords, payment details, or other sensitive information. Messages may be retained by that handler under its own policies.</p></section>
      <section><h2>Cookies and local storage</h2><p>A first-party preference cookie remembers your cookie choice, and local storage remembers your theme. We do not use advertising or analytics cookies. See the <Link href="/cookies">Cookie Policy</Link> for details.</p></section>
      <section><h2>Service providers and retention</h2><p>Hosting and network providers may process technical request data to operate and secure the service. We do not sell personal information. Contact messages are kept only as long as needed to handle your request or meet applicable obligations.</p></section>
      <section><h2>Your choices</h2><p>You can clear the site’s cookies and local storage in your browser. For a privacy question or request about a contact message, please use our <Link href="/contact">contact form</Link>.</p></section>
      <section><h2>Policy updates</h2><p>We may update this policy when the service or its data practices change. The updated date above shows when it was last revised.</p></section>
      <p className="policy-back"><Link href="/">← Back to OG Inspector</Link></p>
    </article>
  </main>;
}
