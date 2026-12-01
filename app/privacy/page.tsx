import Link from "next/link";
import { BrandGlyph } from "@/components/BrandIcons";
import { AuthNavigation } from "@/components/AuthNavigation";

export const metadata = { title: "Privacy Policy", description: "How OG Inspector handles inspection data, image creation, and contact messages." };

export default function PrivacyPage() {
  return <main className="policy-page"><header className="site-header policy-header"><Link className="brand" href="/"><BrandGlyph size={32} /><span>OG Inspector<span className="brand-period">.</span></span></Link><div className="header-actions"><Link className="header-link" href="/">Back to the studio ↗</Link><AuthNavigation /></div></header>
    <article className="policy-content"><p className="eyebrow">YOUR DATA, IN PLAIN LANGUAGE</p><h1>Privacy <em>policy.</em></h1><p className="policy-lead">Last updated: December 1, 2026</p>
      <section><h2>Information you provide</h2><p>When you inspect a URL, the URL is sent to our server to fetch publicly available page metadata and check the page’s social image URLs. Social images shown in previews are fetched through our server with size and destination checks; your browser does not contact those image hosts directly. Inspection results are shown to you and are not saved to an account. When you create an OG image, its text and design are processed in your browser and are not uploaded by the image maker.</p></section>
      <section><h2>Account information</h2><p>If you create an account, Clerk processes the sign-in credentials and session information needed to authenticate you. OG Inspector receives your account identifier and the basic profile information displayed in your account area. The current plan is read from server-controlled account metadata. Inspection history, usage totals, and billing details are not stored by OG Inspector at this time. See <a href="https://clerk.com/legal/privacy" target="_blank" rel="noopener noreferrer">Clerk’s privacy information</a> for its handling of authentication data.</p></section>
      <section><h2>Contact messages</h2><p>If you send a message through the contact form, we send the details to our configured contact handler so we can respond. Please do not include passwords, payment details, or other sensitive information. Messages may be retained by that handler under its own policies.</p></section>
      <section><h2>Cookies and local storage</h2><p>A first-party preference cookie remembers your cookie choice, local storage remembers your theme, and Clerk may use essential cookies to maintain signed-in sessions. We do not use advertising or analytics cookies. See the <Link href="/cookies">Cookie Policy</Link> for details.</p></section>
      <section><h2>Service providers and retention</h2><p>Hosting and network providers may process technical request data to operate and secure the service. We do not sell personal information. Contact messages are kept only as long as needed to handle your request or meet applicable obligations.</p></section>
      <section><h2>Your choices</h2><p>You can clear the site’s cookies and local storage in your browser. For a privacy question or request about a contact message, please use our <Link href="/contact">contact form</Link>.</p></section>
      <section><h2>Policy updates</h2><p>We may update this policy when the service or its data practices change. The updated date above shows when it was last revised.</p></section>
      <p className="policy-back"><Link href="/">← Back to OG Inspector</Link></p>
    </article>
  </main>;
}
