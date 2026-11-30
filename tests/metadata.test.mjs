import { describe, expect, test } from "bun:test";
import { applyImageChecks, extractPageMetadata } from "../lib/meta-extractor.ts";
import { readImageDimensions, validateSocialImage } from "../lib/image-validation.ts";
import { evaluateMetaHealth } from "../lib/health-score.ts";

describe("metadata extraction", () => {
  test("extracts a valid page and resolves relative URLs against the final redirected URL", () => {
    const html = `<html><head><title>Page title</title><meta property="og:title" content="Article title"><meta property="og:description" content="A useful description"><meta property="og:image" content="/social/card.png"><meta property="og:url" content="https://www.example.com/article"><link rel="canonical" href="/article"></head></html>`;
    const result = extractPageMetadata(html, "https://example.com/old", "https://www.example.com/article");
    expect(result.title).toBe("Article title");
    expect(result.titleSource).toBe("og:title");
    expect(result.images[0].url).toBe("https://www.example.com/social/card.png");
    expect(result.canonicalUrl).toBe("https://www.example.com/article");
    expect(result.finalUrl).toBe("https://www.example.com/article");
  });

  test("detects missing fields and leaves absent Twitter card values absent", () => {
    const result = extractPageMetadata("<html><head><title>Fallback</title></head></html>", "https://example.com", "https://example.com/");
    expect(result.title).toBe("Fallback");
    expect(result.titleSource).toBe("html-title");
    expect(result.twitterCardPresent).toBe(false);
    expect(result.twitterCard).toBe("");
    expect(result.images).toHaveLength(0);
    expect(result.canonicalPresent).toBe(false);
  });

  test("records duplicate and empty metadata tags", () => {
    const html = `<meta property="og:title" content="First"><meta property="og:title" content="Second"><meta name="twitter:card" content="">`;
    const result = extractPageMetadata(html, "https://example.com", "https://example.com/");
    expect(result.duplicateTags).toContainEqual({ name: "og:title", count: 2, values: ["First", "Second"] });
    expect(result.emptyTags).toContain("twitter:card");
    expect(result.twitterCardPresent).toBe(true);
    expect(result.twitterCard).toBe("");
  });

  test("does not select an invalid image for browser preview when a later image is valid", () => {
    const metadata = extractPageMetadata(`<meta property="og:image" content="javascript:alert(1)"><meta name="twitter:image" content="https://cdn.example/image.png">`, "https://example.com", "https://example.com/");
    const checked = applyImageChecks(metadata, [
      { ...metadata.images[0], status: "invalid-url", isHttps: false },
      { ...metadata.images[1], status: "valid", isHttps: true, finalUrl: "https://cdn.example/image.png", width: 1200, height: 630 },
    ]);
    expect(checked.image).toBe("https://cdn.example/image.png");
    expect(checked.imageWidth).toBe(1200);
  });

  test("scores missing tags as missing and includes check evidence and score weights", () => {
    const metadata = extractPageMetadata("<html><head><title>Fallback</title><meta name='description' content='A page description'></head></html>", "https://example.com", "https://example.com/");
    const report = evaluateMetaHealth(metadata);
    expect(report.metrics.hasTwitterCard).toBe(false);
    expect(report.issues.find((issue) => issue.id === "twitter-card-missing")).toMatchObject({ severity: "warning", scoreImpact: -5, evidence: "twitter:card is missing." });
    expect(report.issues.every((issue) => typeof issue.evidence === "string" && typeof issue.scoreImpact === "number")).toBe(true);
    expect(report.scoringNote).toContain("not a search ranking");
  });
});

describe("social image validation", () => {
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jY8sAAAAASUVORK5CYII=", "base64");
  const baseImage = { url: "https://cdn.example/card.png", source: "og:image", status: "pending", isHttps: true };

  test("reads PNG dimensions from the file header", () => {
    expect(readImageDimensions(png, "image/png")).toEqual({ width: 1, height: 1 });
  });

  test("validates content type, bytes, and actual dimensions", async () => {
    const result = await validateSocialImage(baseImage, async () => ({
      url: baseImage.url,
      status: 200,
      headers: { "content-type": "image/png" },
      body: png,
    }));
    expect(result).toMatchObject({ status: "valid", width: 1, height: 1, contentType: "image/png", isHttps: true });
  });

  test("rejects HTML returned from an image URL and invalid image bytes", async () => {
    const html = await validateSocialImage(baseImage, async () => ({ url: baseImage.url, status: 200, headers: { "content-type": "text/html" }, body: Buffer.from("<html>") }));
    expect(html.status).toBe("invalid-type");
    const invalid = await validateSocialImage(baseImage, async () => ({ url: baseImage.url, status: 200, headers: { "content-type": "image/png" }, body: Buffer.from("not an image") }));
    expect(invalid.status).toBe("invalid-content");
  });
});
