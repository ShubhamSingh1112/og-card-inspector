import { describe, expect, test } from "bun:test";
import {
  DEFAULT_USAGE_LIMITS,
  hasTrustedVercelIpSource,
  inspectionLimitForPlan,
  PREVIEW_CACHE_HEADERS,
  PREVIEW_CACHE_SECONDS,
  PREVIEW_WINDOW_MS,
  readUsageLimits,
  retryAfterSeconds,
  usageLimitsEnabled,
  usageLimitError,
  utcDayResetAt,
} from "../lib/usage-policy.ts";

describe("configurable usage policy", () => {
  test("uses the approved starter caps", () => {
    expect(DEFAULT_USAGE_LIMITS).toEqual({
      anonymousInspectionsPerDay: 7,
      freeInspectionsPerDay: 30,
      proInspectionsPerDay: 100,
      imagePreviewsPerHour: 30,
    });
    expect(PREVIEW_WINDOW_MS).toBe(60 * 60 * 1000);
    expect(PREVIEW_CACHE_SECONDS).toBe(3600);
    expect(PREVIEW_CACHE_HEADERS).toEqual({
      "Vercel-CDN-Cache-Control": "public, s-maxage=3600",
      "Cache-Control": "public, max-age=3600",
    });
  });

  test("does not enforce until the explicit feature flag is exactly true", () => {
    expect(usageLimitsEnabled({})).toBe(false);
    expect(usageLimitsEnabled({ OG_USAGE_LIMITS_ENABLED: "false" })).toBe(false);
    expect(usageLimitsEnabled({ OG_USAGE_LIMITS_ENABLED: "yes" })).toBe(false);
    expect(usageLimitsEnabled({ OG_USAGE_LIMITS_ENABLED: "true" })).toBe(true);
  });

  test("accepts forwarded client identity only in a Vercel production environment", () => {
    expect(hasTrustedVercelIpSource({ NODE_ENV: "production", VERCEL: "1" })).toBe(true);
    expect(hasTrustedVercelIpSource({ NODE_ENV: "production", VERCEL: "" })).toBe(false);
    expect(hasTrustedVercelIpSource({ NODE_ENV: "development" })).toBe(true);
  });

  test("allows explicit safe integer configuration overrides", () => {
    expect(readUsageLimits({
      OG_LIMIT_ANONYMOUS_INSPECTIONS_PER_DAY: "9",
      OG_LIMIT_FREE_INSPECTIONS_PER_DAY: "40",
      OG_LIMIT_PRO_INSPECTIONS_PER_DAY: "200",
      OG_LIMIT_IMAGE_PREVIEWS_PER_HOUR: "45",
    })).toEqual({
      anonymousInspectionsPerDay: 9,
      freeInspectionsPerDay: 40,
      proInspectionsPerDay: 200,
      imagePreviewsPerHour: 45,
    });
  });

  test("rejects malformed or unsafe configuration rather than silently changing policy", () => {
    expect(() => readUsageLimits({ OG_LIMIT_FREE_INSPECTIONS_PER_DAY: "30.5" })).toThrow();
    expect(() => readUsageLimits({ OG_LIMIT_IMAGE_PREVIEWS_PER_HOUR: "0" })).toThrow();
    expect(() => readUsageLimits({ OG_LIMIT_PRO_INSPECTIONS_PER_DAY: "1000001" })).toThrow();
  });

  test("selects inspection caps by resolved server plan", () => {
    expect(inspectionLimitForPlan("anonymous", DEFAULT_USAGE_LIMITS)).toBe(7);
    expect(inspectionLimitForPlan("free", DEFAULT_USAGE_LIMITS)).toBe(30);
    expect(inspectionLimitForPlan("pro", DEFAULT_USAGE_LIMITS)).toBe(100);
  });
});

describe("quota time behavior", () => {
  test("daily inspection windows reset at the next UTC midnight", () => {
    expect(utcDayResetAt(Date.parse("2026-12-01T00:00:00.000Z"))).toBe(Date.parse("2026-12-02T00:00:00.000Z"));
    expect(utcDayResetAt(Date.parse("2026-12-01T23:59:59.999Z"))).toBe(Date.parse("2026-12-02T00:00:00.000Z"));
    expect(utcDayResetAt(Date.parse("2026-12-31T23:59:59.999Z"))).toBe(Date.parse("2027-01-01T00:00:00.000Z"));
  });

  test("retry-after rounds up and never returns zero", () => {
    expect(retryAfterSeconds(10_001, 10_000)).toBe(1);
    expect(retryAfterSeconds(10_000, 10_000)).toBe(1);
    expect(retryAfterSeconds(11_001, 10_000)).toBe(2);
  });

  test("limit responses expose a stable structured code and exact reset timestamp", () => {
    expect(usageLimitError("daily_inspection_limit", 7, Date.parse("2026-12-02T00:00:00.000Z"), Date.parse("2026-12-01T23:59:00.000Z"))).toEqual({
      success: false,
      code: "daily_inspection_limit",
      error: "You have used all inspections available for today. Your limit resets at 00:00 UTC.",
      limit: 7,
      remaining: 0,
      resetAt: "2026-12-02T00:00:00.000Z",
      retryAfterSeconds: 60,
    });
    expect(usageLimitError("hourly_preview_limit", 30, 3_600_500, 500).code).toBe("hourly_preview_limit");
  });
});
