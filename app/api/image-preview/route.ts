import { NextResponse } from "next/server";
import { isSafeImageDimensions, readImageDimensions } from "@/lib/image-validation";
import { fetchPublicResource, SafeFetchError } from "@/lib/safe-fetch";

export const runtime = "nodejs";

const MAX_PREVIEW_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif"]);

function failure(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: Request) {
  const imageUrl = new URL(request.url).searchParams.get("url");
  if (!imageUrl) return failure("Missing image URL.", 400);
  try {
    const image = await fetchPublicResource(imageUrl, { maxBytes: MAX_PREVIEW_BYTES, timeoutMs: 4_000, maxRedirects: 3 });
    const contentType = (image.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
    if (!IMAGE_TYPES.has(contentType)) return failure("The URL did not return a supported image.", 415);
    const dimensions = readImageDimensions(image.body, contentType);
    if (!dimensions && contentType !== "image/avif") return failure("The image file could not be decoded.", 415);
    if (dimensions && !isSafeImageDimensions(dimensions)) return failure("The image exceeds the 20 megapixel preview limit.", 413);

    return new Response(new Uint8Array(image.body), {
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(image.body.length),
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Referrer-Policy": "no-referrer",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof SafeFetchError) {
      if (error.code === "invalid_url") return failure(error.message, 400);
      if (error.code === "blocked") return failure(error.message, 403);
      if (error.code === "too_large") return failure("The image exceeds the 5 MB preview limit.", 413);
      if (error.code === "timeout") return failure("The image server took too long to respond.", 504);
      return failure("The image could not be fetched.", 502);
    }
    return failure("The image could not be previewed.", 502);
  }
}
