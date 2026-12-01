import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { BrandGlyph } from "@/components/BrandIcons";
import { AuthNavigation } from "@/components/AuthNavigation";
import { AuthPageFrame, AuthSetupNotice } from "@/components/AuthPageFrame";
import { getAccountEntitlements } from "@/lib/account-entitlements";
import { isClerkConfigured } from "@/lib/clerk-config";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My account", description: "View your OG Inspector account and current plan." };

export default async function AccountPage() {
  if (!isClerkConfigured()) {
    return <AuthPageFrame eyebrow="ACCOUNT" title="Your account." description="Account access will be ready when Clerk credentials are configured."><AuthSetupNotice /></AuthPageFrame>;
  }

  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn({ returnBackUrl: "/account" });
  const account = await getAccountEntitlements(userId);
  const planName = account.plan === "pro" ? "Pro" : "Free";

  return <main className="account-page">
    <header className="site-header account-header">
      <Link className="brand" href="/"><BrandGlyph size={32} /><span>OG Inspector<span className="brand-period">.</span></span></Link>
      <div className="header-actions"><Link className="header-link" href="/">Back to inspector</Link><AuthNavigation /></div>
    </header>
    <section className="account-content">
      <p className="eyebrow"><span className="eyebrow-dot" /> YOUR OG INSPECTOR ACCOUNT</p>
      <h1>Welcome, <em>{account.displayName}</em>.</h1>
      <p className="account-email">{account.email}</p>
      <div className="account-grid">
        <section className="account-panel account-plan" aria-labelledby="account-plan-title">
          <p className="eyebrow">CURRENT PLAN</p><h2 id="account-plan-title">{planName}</h2>
          <p>{account.plan === "pro" ? "Pro access is enabled for this account." : "Your free account is ready to use."}</p>
        </section>
        <section className="account-panel" aria-labelledby="account-usage-title">
          <p className="eyebrow">USAGE</p><h2 id="account-usage-title">Usage totals are not shown here</h2>
          <p>When enabled, server-side limits apply to inspections and uncached image previews. This account page does not display usage totals or reset dates.</p>
        </section>
        <section className="account-panel" aria-labelledby="account-billing-title">
          <p className="eyebrow">BILLING</p><h2 id="account-billing-title">No billing period</h2>
          <p>Subscriptions and paid upgrades are not connected yet. No payment details are collected here.</p>
          {account.plan === "free" && <Link className="account-contact-link" href="/contact">Contact the team</Link>}
        </section>
        <section className="account-panel" aria-labelledby="account-security-title">
          <p className="eyebrow">PROFILE &amp; SECURITY</p><h2 id="account-security-title">Manage your sign-in</h2>
          <p>Use the account menu in the header to manage profile settings or sign out.</p>
        </section>
      </div>
    </section>
  </main>;
}
