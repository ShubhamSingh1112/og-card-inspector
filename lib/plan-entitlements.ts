export type Plan = "anonymous" | "free" | "pro";
export type PlanCapability = "accountAccess";

const capabilities: Record<Plan, Record<PlanCapability, boolean>> = {
  anonymous: { accountAccess: false },
  free: { accountAccess: true },
  pro: { accountAccess: true },
};

export function resolvePlan(isAuthenticated: boolean, privateMetadata?: unknown): Plan {
  if (!isAuthenticated) return "anonymous";
  if (!privateMetadata || typeof privateMetadata !== "object" || Array.isArray(privateMetadata)) return "free";
  return (privateMetadata as Record<string, unknown>).ogInspectorPlan === "pro" ? "pro" : "free";
}

export function getPlanCapabilities(plan: Plan) {
  return capabilities[plan];
}
