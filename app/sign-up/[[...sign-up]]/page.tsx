import type { Metadata } from "next";
import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";
import { AuthPageFrame, AuthSetupNotice } from "@/components/AuthPageFrame";
import { isClerkConfigured } from "@/lib/clerk-config";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Create your account", description: "Create a free OG Inspector account." };

export default function SignUpPage() {
  return <AuthPageFrame eyebrow="YOUR SOCIAL SHARING WORKSPACE" title="Create your account." description="Sign up for a free account. You can still use the public inspector without signing in.">
    {isClerkConfigured()
      ? <Suspense fallback={<div className="auth-loading" role="status">Loading secure sign-up…</div>}><SignUp routing="path" path="/sign-up" signInUrl="/sign-in" /></Suspense>
      : <AuthSetupNotice />}
  </AuthPageFrame>;
}
