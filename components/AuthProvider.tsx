import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { ui } from "@clerk/ui";
import { isClerkConfigured } from "@/lib/clerk-config";

export function AuthProvider({ children }: { children: ReactNode }) {
  if (!isClerkConfigured()) return children;

  return (
    <ClerkProvider
      ui={ui}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/account"
      signUpFallbackRedirectUrl="/account"
      appearance={{ variables: { colorPrimary: "var(--red)", colorBackground: "var(--paper-raised)" } }}
    >
      {children}
    </ClerkProvider>
  );
}
