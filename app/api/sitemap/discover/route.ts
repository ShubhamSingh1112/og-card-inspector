import { NextResponse } from "next/server";
import { normalizeHttpUrl, SafeFetchError } from "@/lib/safe-fetch";
import { checkDailyInspectionLimit, quotaExceededResponse, UsageLimitUnavailableError, usageUnavailableResponse } from "@/lib/usage-limiter";
import { discoverSitemap, MAX_SCAN_SELECTION, SitemapError } from "@/lib/sitemap";
import { usageLimitsEnabled } from "@/lib/usage-policy";

export const runtime = "nodejs";

function failure(code: string, message: string, status: number) {
  return NextResponse.json({ success: false, code, error: message }, { status, headers: { "Cache-Control": "private, no-store" } });
}

function safeFetchFailure(error: SafeFetchError) {
  switch (error.code) {
    case "invalid_url": return failure("invalid_url", error.message, 400);
    case "blocked": return failure("blocked", error.message, 403);
    case "too_large": return failure("sitemap_too_large", "The sitemap exceeds the 1 MB discovery limit.", 413);
    case "timeout": return failure("sitemap_timeout", "The sitemap server took too long to respond.", 504);
    case "dns": return failure("sitemap_dns", "The sitemap hostname could not be resolved.", 502);
    case "upstream": return failure("sitemap_unavailable", "The sitemap could not be fetched.", error.statusCode === 404 ? 404 : 502);
    default: return failure("sitemap_unavailable", "The sitemap could not be fetched safely.", 502);
  }
}

export async function GET(request: Request) {
  const target = new URL(request.url).searchParams.get("url");
  if (!target) return failure("missing_url", "Enter a website URL or sitemap URL.", 400);

  try {
    const normalizedUrl = normalizeHttpUrl(target);
    if (!usageLimitsEnabled()) {
      return failure("usage_limits_required", "Sitemap scanning is available after Redis-backed usage limits are configured and enabled.", 503);
    }

    const quota = await checkDailyInspectionLimit(request);
    if (!quota.allowed) return quotaExceededResponse(quota);
    if (!quota.enforced) {
      return failure("usage_limits_required", "Sitemap scanning requires active usage limits.", 503);
    }

    const discovered = await discoverSitemap(normalizedUrl.href);
    return NextResponse.json({
      success: true,
      data: {
        ...discovered,
        dailyLimit: quota.limit,
        inspectionsRemaining: quota.remaining,
        maxScanPages: Math.min(quota.remaining, MAX_SCAN_SELECTION, discovered.pages.length),
        discoveryInspectionCost: 1,
      },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof UsageLimitUnavailableError) return usageUnavailableResponse();
    if (error instanceof SafeFetchError) return safeFetchFailure(error);
    if (error instanceof SitemapError) {
      const status = error.code === "not_found" ? 404 : error.code === "invalid_sitemap" ? 415 : error.code === "too_many_pages" ? 413 : 502;
      return failure(error.code, error.message, status);
    }
    return failure("sitemap_unavailable", "The sitemap could not be discovered. Check the URL and try again.", 502);
  }
}
