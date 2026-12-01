import "server-only";

import { clerkClient } from "@clerk/nextjs/server";
import { getPlanCapabilities, resolvePlan } from "@/lib/plan-entitlements";

export async function getAccountEntitlements(userId: string) {
  const client = await clerkClient();
  const user = await client.users.getUser(userId);
  const plan = resolvePlan(true, user.privateMetadata);
  const primaryEmail = user.emailAddresses.find((email) => email.id === user.primaryEmailAddressId)?.emailAddress ?? "";

  return {
    userId: user.id,
    displayName: user.fullName || user.username || user.firstName || "OG Inspector member",
    email: primaryEmail,
    plan,
    capabilities: getPlanCapabilities(plan),
  };
}
