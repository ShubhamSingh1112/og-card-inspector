import { NextResponse } from "next/server";
import { extractPageMetadata, applyImageChecks } from "@/lib/meta-extractor";
import { validateSocialImages } from "@/lib/image-validation";
import { fetchPublicResource, normalizeHttpUrl, SafeFetchError } from "@/lib/safe-fetch";
import { checkDailyInspectionLimit, quotaExceededResponse, UsageLimitUnavailableError, usageUnavailableResponse } from "@/lib/usage-limiter";

export const runtime = "nodejs";

const MAX_HTML_BYTES = 2 * 1024 * 1024;
const HTML_CONTENT_TYPES = new Set(["text/html", "application/xhtml+xml"]);

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { success: false, error: message },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}

function safeFetchResponse(error: SafeFetchError) {
  switch (error.code) {
    case "invalid_url": return errorResponse(error.message, 400);
    case "blocked": return errorResponse(error.message, 403);
    case "too_large": return errorResponse("The page response exceeds the 2 MB inspection limit.", 413);
    case "timeout": return errorResponse("The page took too long to respond. Try again later.", 504);
    case "dns": return errorResponse("The website hostname could not be resolved.", 502);
    case "redirect": return errorResponse(error.message, 502);
    default: return errorResponse(error.statusCode ? `The website returned HTTP ${error.statusCode}.` : "The page could not be fetched. It may be unavailable or block automated inspection.", 502);
  }
}

export async function GET(request: Request) {
  const targetUrl = new URL(request.url).searchParams.get("url");
  if (!targetUrl) return errorResponse('Missing "url" query parameter.', 400);

  try {
    const normalizedUrl = normalizeHttpUrl(targetUrl);
    const quota = await checkDailyInspectionLimit(request);
    if (!quota.allowed) return quotaExceededResponse(quota);
    const page = await fetchPublicResource(normalizedUrl.href, { maxBytes: MAX_HTML_BYTES, timeoutMs: 6_000, maxRedirects: 5 });
    const contentType = (page.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
    if (!HTML_CONTENT_TYPES.has(contentType)) {
      return errorResponse("The URL did not return an HTML page that can be inspected.", 415);
    }

    const metadata = extractPageMetadata(page.body.toString("utf8"), normalizedUrl.href, page.url);
    const imageChecks = await validateSocialImages(metadata.images);
    const completeMetadata = applyImageChecks(metadata, imageChecks);
    return NextResponse.json(
      { success: true, data: completeMetadata, timestamp: Date.now() },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error instanceof UsageLimitUnavailableError) return usageUnavailableResponse();
    if (error instanceof SafeFetchError) return safeFetchResponse(error);
    return errorResponse("The page could not be inspected. Please check the URL and try again.", 502);
  }
}
