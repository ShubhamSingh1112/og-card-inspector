import "server-only";

import { createHmac, randomUUID } from "node:crypto";
import { Redis } from "@upstash/redis";
import { auth } from "@clerk/nextjs/server";
import { ipAddress } from "@vercel/functions";
import { getAccountEntitlements } from "@/lib/account-entitlements";
import { isClerkConfigured } from "@/lib/clerk-config";
import type { Plan } from "@/lib/plan-entitlements";
import {
  inspectionLimitForPlan,
  hasTrustedVercelIpSource,
  PREVIEW_WINDOW_MS,
  readUsageLimits,
  UTC_DAY_MS,
  usageLimitsEnabled,
  usageLimitError,
} from "@/lib/usage-policy";

const DAILY_INSPECTION_SCRIPT = `
local nowParts = redis.call("TIME")
local nowMs = tonumber(nowParts[1]) * 1000 + math.floor(tonumber(nowParts[2]) / 1000)
local dayMs = ${UTC_DAY_MS}
local day = math.floor(nowMs / dayMs)
local resetAt = (day + 1) * dayMs
local key = KEYS[1] .. ":" .. day
local limit = tonumber(ARGV[1])
local count = tonumber(redis.call("GET", key) or "0")
if count >= limit then
  return {0, count, limit, resetAt}
end
count = redis.call("INCR", key)
if count == 1 then
  redis.call("PEXPIREAT", key, resetAt)
end
return {1, count, limit - count, resetAt}
`;

const HOURLY_PREVIEW_SCRIPT = `
local nowParts = redis.call("TIME")
local nowMs = tonumber(nowParts[1]) * 1000 + math.floor(tonumber(nowParts[2]) / 1000)
local windowMs = ${PREVIEW_WINDOW_MS}
local limit = tonumber(ARGV[1])
local requestId = ARGV[2]
redis.call("ZREMRANGEBYSCORE", KEYS[1], "-inf", nowMs - windowMs)
local count = redis.call("ZCARD", KEYS[1])
local oldest = redis.call("ZRANGE", KEYS[1], 0, 0, "WITHSCORES")
if count >= limit then
  return {0, count, limit, tonumber(oldest[2]) + windowMs}
end
redis.call("ZADD", KEYS[1], nowMs, requestId)
redis.call("PEXPIRE", KEYS[1], windowMs)
local nextOldest = redis.call("ZRANGE", KEYS[1], 0, 0, "WITHSCORES")
return {1, count + 1, limit - count - 1, tonumber(nextOldest[2]) + windowMs}
`;

type RedisDecision = [number, number, number, number];

export type QuotaDecision =
  | { enforced: false; allowed: true }
  | { enforced: true; allowed: true; limit: number; remaining: number; resetAt: number }
  | { enforced: true; allowed: false; limit: number; remaining: 0; resetAt: number; error: ReturnType<typeof usageLimitError> };

export class UsageLimitUnavailableError extends Error {
  constructor(message = "Usage limits are temporarily unavailable.") {
    super(message);
    this.name = "UsageLimitUnavailableError";
  }
}

let redisClient: Redis | undefined;

function redis() {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    throw new UsageLimitUnavailableError("Usage limit storage is not configured.");
  }
  redisClient ??= Redis.fromEnv();
  return redisClient;
}

function keyedIdentifier(scope: string, identifier: string): string {
  const secret = process.env.OG_USAGE_LIMITS_HASH_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new UsageLimitUnavailableError("Usage limit hashing is not configured.");
  }
  const digest = createHmac("sha256", secret).update(`${scope}:${identifier}`).digest("hex");
  return `og-inspector:${scope}:${digest}`;
}

type RequestSubject = { identifier: string; plan: Plan };

async function requestSubject(request: Request, resolvePlan: boolean): Promise<RequestSubject> {
  if (isClerkConfigured()) {
    try {
      const { userId } = await auth();
      if (userId) {
        const plan = resolvePlan ? (await getAccountEntitlements(userId)).plan : "free";
        return { identifier: `user:${userId}`, plan };
      }
    } catch {
      throw new UsageLimitUnavailableError("The signed-in account could not be verified for its usage limit.");
    }
  }

  if (!hasTrustedVercelIpSource()) {
    throw new UsageLimitUnavailableError("Anonymous usage limits require a trusted Vercel request.");
  }
  const trustedIp = ipAddress(request);
  if (trustedIp) return { identifier: `ip:${trustedIp}`, plan: "anonymous" };
  if (process.env.NODE_ENV !== "production") return { identifier: "ip:local-development", plan: "anonymous" };
  throw new UsageLimitUnavailableError("A trusted client IP is not available for anonymous usage limits.");
}

function redisResult(value: unknown): RedisDecision {
  if (!Array.isArray(value) || value.length !== 4 || value.some((entry) => !Number.isFinite(Number(entry)))) {
    throw new UsageLimitUnavailableError("Usage limit storage returned an invalid response.");
  }
  return value.map(Number) as RedisDecision;
}

function toDecision(result: RedisDecision, kind: "daily_inspection_limit" | "hourly_preview_limit"): QuotaDecision {
  const [allowed, usedOrCount, limit, resetAt] = result;
  if (allowed === 1) {
    return { enforced: true, allowed: true, limit, remaining: Math.max(0, limit - usedOrCount), resetAt };
  }
  if (allowed !== 0) throw new UsageLimitUnavailableError("Usage limit storage returned an invalid decision.");
  return {
    enforced: true,
    allowed: false,
    limit,
    remaining: 0,
    resetAt,
    error: usageLimitError(kind, limit, resetAt),
  };
}

export async function checkDailyInspectionLimit(request: Request): Promise<QuotaDecision> {
  if (!usageLimitsEnabled()) return { enforced: false, allowed: true };
  try {
    const limits = readUsageLimits();
    const subject = await requestSubject(request, true);
    const limit = inspectionLimitForPlan(subject.plan, limits);
    const identifier = keyedIdentifier("daily-inspection", subject.identifier);
    const result = await redis().eval<[string], unknown>(DAILY_INSPECTION_SCRIPT, [identifier], [String(limit)]);
    return toDecision(redisResult(result), "daily_inspection_limit");
  } catch (error) {
    if (error instanceof UsageLimitUnavailableError) throw error;
    throw new UsageLimitUnavailableError();
  }
}

export async function checkImagePreviewLimit(request: Request): Promise<QuotaDecision> {
  if (!usageLimitsEnabled()) return { enforced: false, allowed: true };
  try {
    const limits = readUsageLimits();
    const subject = await requestSubject(request, false);
    const identifier = keyedIdentifier("hourly-image-preview", subject.identifier);
    const result = await redis().eval<[string, string], unknown>(HOURLY_PREVIEW_SCRIPT, [identifier], [String(limits.imagePreviewsPerHour), randomUUID()]);
    return toDecision(redisResult(result), "hourly_preview_limit");
  } catch (error) {
    if (error instanceof UsageLimitUnavailableError) throw error;
    throw new UsageLimitUnavailableError();
  }
}

export function usageUnavailableResponse() {
  return Response.json(
    { success: false, code: "usage_limits_unavailable", error: "Usage limits are temporarily unavailable. Please try again shortly." },
    { status: 503, headers: { "Cache-Control": "private, no-store", "Retry-After": "30" } },
  );
}

export function quotaExceededResponse(decision: Extract<QuotaDecision, { allowed: false }>) {
  const retryAfterSeconds = decision.error.retryAfterSeconds;
  return Response.json(decision.error, {
    status: 429,
    headers: {
      "Cache-Control": "private, no-store",
      "Retry-After": String(retryAfterSeconds),
      "X-RateLimit-Limit": String(decision.limit),
      "X-RateLimit-Remaining": "0",
      "X-RateLimit-Reset": String(Math.ceil(decision.resetAt / 1000)),
    },
  });
}

