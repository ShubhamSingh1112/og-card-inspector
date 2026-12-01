import { describe, expect, test } from "bun:test";
import { getPlanCapabilities, resolvePlan } from "../lib/plan-entitlements.ts";

describe("server plan entitlements", () => {
  test("anonymous visitors do not receive account access", () => {
    expect(resolvePlan(false, { ogInspectorPlan: "pro" })).toBe("anonymous");
    expect(getPlanCapabilities("anonymous").accountAccess).toBe(false);
  });

  test("authenticated users default to the free plan", () => {
    expect(resolvePlan(true)).toBe("free");
    expect(resolvePlan(true, {})).toBe("free");
    expect(getPlanCapabilities("free").accountAccess).toBe(true);
  });

  test("only a server private metadata plan can grant Pro", () => {
    expect(resolvePlan(true, { ogInspectorPlan: "pro" })).toBe("pro");
    expect(resolvePlan(true, { unsafeMetadata: { ogInspectorPlan: "pro" } })).toBe("free");
    expect(resolvePlan(true, { ogInspectorPlan: "enterprise" })).toBe("free");
  });
});
