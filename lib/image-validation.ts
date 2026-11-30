import { fetchPublicResource, SafeFetchError } from "@/lib/safe-fetch";
import type { SocialImageCheck } from "@/types";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGES_TO_CHECK = 4;
const MAX_IMAGE_PIXELS = 20_000_000;
const ACCEPTED_TYPES = new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif"]);

function uint24le(bytes: Buffer, offset: number) {
  return bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16);
}

export function readImageDimensions(bytes: Buffer, contentType: string): { width: number; height: number } | null {
  if (contentType === "image/png" && bytes.length >= 45 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) && bytes.readUInt32BE(8) === 13 && bytes.toString("ascii", 12, 16) === "IHDR" && bytes.includes(Buffer.from("IDAT")) && bytes.toString("ascii", bytes.length - 8, bytes.length - 4) === "IEND") {
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (contentType === "image/gif" && bytes.length >= 14 && bytes[bytes.length - 1] === 0x3b && /^GIF8[79]a$/.test(bytes.toString("ascii", 0, 6))) {
    return { width: bytes.readUInt16LE(6), height: bytes.readUInt16LE(8) };
  }
  if (contentType === "image/jpeg" && bytes.length >= 6 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9) {
    let offset = 2;
    while (offset + 4 < bytes.length) {
      if (bytes[offset] !== 0xff) { offset += 1; continue; }
      const marker = bytes[offset + 1];
      if (marker === 0xd9 || marker === 0xda) break;
      const segmentLength = bytes.readUInt16BE(offset + 2);
      if (segmentLength < 2 || offset + 2 + segmentLength > bytes.length) break;
      const isFrame = (marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) || (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf);
      if (isFrame && segmentLength >= 7) return { height: bytes.readUInt16BE(offset + 5), width: bytes.readUInt16BE(offset + 7) };
      offset += segmentLength + 2;
    }
    return null;
  }
  if (contentType === "image/webp" && bytes.length >= 30 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" && bytes.readUInt32LE(4) + 8 <= bytes.length) {
    const chunk = bytes.toString("ascii", 12, 16);
    if (chunk === "VP8X") return { width: uint24le(bytes, 24) + 1, height: uint24le(bytes, 27) + 1 };
    if (chunk === "VP8 " && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
      return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
    }
    if (chunk === "VP8L" && bytes[20] === 0x2f && bytes.length >= 25) {
      const b1 = bytes[21], b2 = bytes[22], b3 = bytes[23], b4 = bytes[24];
      return { width: 1 + (((b2 & 0x3f) << 8) | b1), height: 1 + (((b4 & 0x0f) << 10) | (b3 << 2) | ((b2 & 0xc0) >> 6)) };
    }
    return null;
  }
  // AVIF is accepted as a raster social format, but dimensions are not decoded here.
  if (contentType === "image/avif" && bytes.length >= 16 && bytes.toString("ascii", 4, 8) === "ftyp") return null;
  return null;
}

export function isSafeImageDimensions(dimensions: { width: number; height: number }) {
  return Number.isSafeInteger(dimensions.width) && Number.isSafeInteger(dimensions.height)
    && dimensions.width > 0 && dimensions.height > 0
    && dimensions.width <= 20_000 && dimensions.height <= 20_000
    && dimensions.width * dimensions.height <= MAX_IMAGE_PIXELS;
}

function toFailureStatus(error: unknown): SocialImageCheck["status"] {
  if (!(error instanceof SafeFetchError)) return "unavailable";
  switch (error.code) {
    case "invalid_url": return "invalid-url";
    case "blocked": return "blocked";
    case "too_large": return "too-large";
    case "timeout": return "timeout";
    default: return "unavailable";
  }
}

export async function validateSocialImage(
  image: SocialImageCheck,
  fetchResource: typeof fetchPublicResource = fetchPublicResource,
): Promise<SocialImageCheck> {
  try {
    const response = await fetchResource(image.url, { maxBytes: MAX_IMAGE_BYTES, timeoutMs: 2000, maxRedirects: 3 });
    const contentType = (response.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
    if (!ACCEPTED_TYPES.has(contentType)) {
      return { ...image, status: "invalid-type", finalUrl: response.url, httpStatus: response.status, contentType, sizeBytes: response.body.length, message: "Use a publicly accessible PNG, JPEG, GIF, WebP, or AVIF image." };
    }
    const dimensions = readImageDimensions(response.body, contentType);
    if (!dimensions && contentType !== "image/avif") {
      return { ...image, status: "invalid-content", finalUrl: response.url, httpStatus: response.status, contentType, sizeBytes: response.body.length, message: "The response does not contain a readable image in the format declared by its server." };
    }
    if (dimensions && !isSafeImageDimensions(dimensions)) {
      return { ...image, status: "invalid-content", finalUrl: response.url, httpStatus: response.status, contentType, sizeBytes: response.body.length, message: "The image dimensions are invalid or exceed the 20 megapixel inspection limit." };
    }
    const dimensionMismatch = Boolean(dimensions && ((image.declaredWidth && image.declaredWidth !== dimensions.width) || (image.declaredHeight && image.declaredHeight !== dimensions.height)));
    return {
      ...image,
      status: "valid",
      finalUrl: response.url,
      httpStatus: response.status,
      contentType,
      sizeBytes: response.body.length,
      width: dimensions?.width,
      height: dimensions?.height,
      aspectRatio: dimensions ? Number((dimensions.width / dimensions.height).toFixed(3)) : undefined,
      isHttps: image.url.startsWith("https://") && response.url.startsWith("https://"),
      dimensionMismatch,
      message: dimensionMismatch ? "Declared dimensions do not match the image file." : undefined,
    };
  } catch (error) {
    return { ...image, status: toFailureStatus(error), httpStatus: error instanceof SafeFetchError ? error.statusCode : undefined, message: error instanceof Error ? error.message : "The image could not be checked." };
  }
}

export async function validateSocialImages(images: SocialImageCheck[]): Promise<SocialImageCheck[]> {
  const checked = await Promise.all(images.slice(0, MAX_IMAGES_TO_CHECK).map((image) => validateSocialImage(image)));
  const unchecked = images.slice(MAX_IMAGES_TO_CHECK).map((image) => ({ ...image, status: "not-checked" as const, message: `Only the first ${MAX_IMAGES_TO_CHECK} unique image URLs are checked per inspection.` }));
  return [...checked, ...unchecked];
}
