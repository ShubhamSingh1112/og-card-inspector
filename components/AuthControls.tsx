"use client";

import Link from "next/link";
import { Show, UserButton } from "@clerk/nextjs";

export function AuthControls() {
  return (
    <nav className="auth-controls" aria-label="Account">
      <Show when="signed-out">
        <Link className="auth-link" href="/sign-in">Sign in</Link>
        <Link className="auth-join" href="/sign-up">Create account</Link>
      </Show>
      <Show when="signed-in">
        <Link className="auth-link" href="/account">My account</Link>
        <UserButton />
      </Show>
    </nav>
  );
}
