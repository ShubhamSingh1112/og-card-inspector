import type { Plan } from "@/lib/plan-entitlements";

export const DEFAULT_USAGE_LIMITS = Object.freeze({
  anonymousInspectionsPerDay: 7,
  freeInspectionsPerDay: 30,
  proInspectionsPerDay: 100,
  imagePreviewsPerHour: 30,
});

export const UTC_DAY_MS = 24 * 60 * 60 * 1000;
export const PREVIEW_WINDOW_MS = 60 * 60 * 1000;
export const PREVIEW_CACHE_SECONDS = 60 * 60;
export const PREVIEW_CACHE_HEADERS = Object.freeze({
  "Vercel-CDN-Cache-Control": `public, s-maxage=${PREVIEW_CACHE_SECONDS}`,
  "Cache-Control": `public, max-age=${PREVIEW_CACHE_SECONDS}`,
});

export type UsageLimits = {
  anonymousInspectionsPerDay: number;
  freeInspectionsPerDay: number;
  proInspectionsPerDay: number;
  imagePreviewsPerHour: number;
};

export function usageLimitsEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.OG_USAGE_LIMITS_ENABLED === "true";
}

export function hasTrustedVercelIpSource(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV !== "production" || env.VERCEL === "1";
}

function readPositiveInteger(name: string, fallback: number, env: NodeJS.ProcessEnv): number {
  const raw = env[name];
  if (raw === undefined || raw === "") return fallback;
  if (!/^\d+$/.test(raw)) throw new Error(`${name} must be a positive integer.`);
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 1 || value > 1_000_000) {
    throw new Error(`${name} must be an integer between 1 and 1000000.`);
  }
  return value;
}

export function readUsageLimits(env: NodeJS.ProcessEnv = process.env): UsageLimits {
  return {
    anonymousInspectionsPerDay: readPositiveInteger("OG_LIMIT_ANONYMOUS_INSPECTIONS_PER_DAY", DEFAULT_USAGE_LIMITS.anonymousInspectionsPerDay, env),
    freeInspectionsPerDay: readPositiveInteger("OG_LIMIT_FREE_INSPECTIONS_PER_DAY", DEFAULT_USAGE_LIMITS.freeInspectionsPerDay, env),
    proInspectionsPerDay: readPositiveInteger("OG_LIMIT_PRO_INSPECTIONS_PER_DAY", DEFAULT_USAGE_LIMITS.proInspectionsPerDay, env),
    imagePreviewsPerHour: readPositiveInteger("OG_LIMIT_IMAGE_PREVIEWS_PER_HOUR", DEFAULT_USAGE_LIMITS.imagePreviewsPerHour, env),
  };
}

export function inspectionLimitForPlan(plan: Plan, limits: UsageLimits): number {
  switch (plan) {
    case "anonymous": return limits.anonymousInspectionsPerDay;
    case "free": return limits.freeInspectionsPerDay;
    case "pro": return limits.proInspectionsPerDay;
  }
}

export function utcDayResetAt(timestampMs: number): number {
  return (Math.floor(timestampMs / UTC_DAY_MS) + 1) * UTC_DAY_MS;
}

export function retryAfterSeconds(resetAtMs: number, nowMs: number): number {
  return Math.max(1, Math.ceil((resetAtMs - nowMs) / 1000));
}

export function usageLimitError(
  kind: "daily_inspection_limit" | "hourly_preview_limit",
  limit: number,
  resetAt: number,
  now = Date.now(),
) {
  const retryAfterSecondsValue = retryAfterSeconds(resetAt, now);
  const isInspection = kind === "daily_inspection_limit";
  return {
    success: false as const,
    code: kind,
    error: isInspection
      ? "You have used all inspections available for today. Your limit resets at 00:00 UTC."
      : "You have reached the image preview limit. Try again when the rolling 60-minute window has cleared.",
    limit,
    remaining: 0,
    resetAt: new Date(resetAt).toISOString(),
    retryAfterSeconds: retryAfterSecondsValue,
  };
}
