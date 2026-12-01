import type { Metadata } from "next";
import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";
import { AuthPageFrame, AuthSetupNotice } from "@/components/AuthPageFrame";
import { isClerkConfigured } from "@/lib/clerk-config";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in", description: "Sign in to your OG Inspector account." };

export default function SignInPage() {
  return <AuthPageFrame eyebrow="WELCOME BACK" title="Your workspace, ready." description="Sign in to view your OG Inspector account and plan details.">
    {isClerkConfigured()
      ? <Suspense fallback={<div className="auth-loading" role="status">Loading secure sign-in…</div>}><SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" /></Suspense>
      : <AuthSetupNotice />}
  </AuthPageFrame>;
}
