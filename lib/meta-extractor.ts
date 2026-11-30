import * as cheerio from "cheerio";
import type { DuplicateMetaTag, ObservedMetaTag, OgMetadata, SocialImageCheck, SocialImageSource } from "@/types";

export type ImageCandidate = { url: string; source: SocialImageSource };

function valuesFor(tags: Map<string, string[]>, ...names: string[]) {
  for (const name of names) {
    const values = tags.get(name);
    const present = values?.find((value) => value.trim());
    if (present) return present.trim();
  }
  return "";
}

function resolveReference(value: string, baseUrl: string) {
  if (!value) return "";
  try {
    const result = new URL(value, baseUrl);
    return result.protocol === "http:" || result.protocol === "https:" ? result.href : value.trim();
  } catch {
    return value.trim();
  }
}

function positiveDimension(value: string) {
  const parsed = Number.parseInt(value, 10);
  return Number.isSafeInteger(parsed) && parsed > 0 && parsed <= 100_000 ? parsed : null;
}

export function extractPageMetadata(html: string, requestedUrl: string, finalUrl: string): OgMetadata {
  const $ = cheerio.load(html);
  const tags = new Map<string, string[]>();

  $("meta").each((_index, element) => {
    const name = ($(element).attr("property") || $(element).attr("name") || "").trim().toLowerCase();
    if (!name) return;
    const values = tags.get(name) ?? [];
    values.push($(element).attr("content")?.trim() ?? "");
    tags.set(name, values);
  });

  const duplicates: DuplicateMetaTag[] = [...tags.entries()]
    .filter(([, values]) => values.length > 1)
    .map(([name, values]) => ({ name, count: values.length, values }));

  const candidates: ImageCandidate[] = [];
  const addCandidates = (key: string, source: SocialImageSource) => {
    for (const value of tags.get(key) ?? []) {
      if (!value.trim()) continue;
      const url = resolveReference(value, finalUrl);
      if (!candidates.some((candidate) => candidate.url === url)) candidates.push({ url, source });
    }
  };
  addCandidates("og:image:secure_url", "og:image:secure_url");
  addCandidates("og:image", "og:image");
  addCandidates("twitter:image:src", "twitter:image:src");
  addCandidates("twitter:image", "twitter:image");
  addCandidates("image", "image");

  const rawCanonical = $("link[rel~='canonical']").first().attr("href")?.trim() ?? "";
  const rawFavicon = $("link[rel~='icon'], link[rel~='apple-touch-icon']").first().attr("href")?.trim() ?? "";
  const declaredWidth = positiveDimension(valuesFor(tags, "og:image:width"));
  const declaredHeight = positiveDimension(valuesFor(tags, "og:image:height"));
  const ogTitle = valuesFor(tags, "og:title");
  const twitterTitle = valuesFor(tags, "twitter:title");
  const standardTitle = $("title").first().text().trim();
  const ogDescription = valuesFor(tags, "og:description");
  const twitterDescription = valuesFor(tags, "twitter:description");
  const standardDescription = valuesFor(tags, "description");
  const title = ogTitle || twitterTitle || standardTitle;
  const description = ogDescription || twitterDescription || standardDescription;

  const images: SocialImageCheck[] = candidates.map((candidate, index) => ({
    ...candidate,
    status: "pending",
    isHttps: candidate.url.startsWith("https://"),
    declaredWidth: index === 0 ? declaredWidth : null,
    declaredHeight: index === 0 ? declaredHeight : null,
  }));
  const observedTags: ObservedMetaTag[] = [];
  $("meta[property], meta[name]").each((_index, element) => {
    const property = $(element).attr("property")?.trim();
    const name = $(element).attr("name")?.trim();
    const value = $(element).attr("content")?.trim() ?? "";
    const key = (property || name || "").toLowerCase();
    if (!value || (!key.startsWith("og:") && !key.startsWith("twitter:"))) return;
    observedTags.push({ attribute: property ? "property" : "name", name: property || name || "", value });
  });

  return {
    url: requestedUrl,
    finalUrl,
    title,
    standardTitle,
    titleSource: ogTitle ? "og:title" : twitterTitle ? "twitter:title" : standardTitle ? "html-title" : "missing",
    description,
    descriptionSource: ogDescription ? "og:description" : twitterDescription ? "twitter:description" : standardDescription ? "description" : "missing",
    image: images[0]?.url ?? "",
    imageWidth: null,
    imageHeight: null,
    declaredImageWidth: declaredWidth,
    declaredImageHeight: declaredHeight,
    images,
    duplicateTags: duplicates,
    observedTags,
    emptyTags: [...tags.entries()].filter(([, values]) => values.some((value) => !value)).map(([name]) => name),
    ogTitlePresent: Boolean(ogTitle),
    ogDescriptionPresent: Boolean(ogDescription),
    ogImagePresent: [...(tags.get("og:image") ?? []), ...(tags.get("og:image:secure_url") ?? [])].some(Boolean),
    canonicalPresent: Boolean(rawCanonical),
    ogUrlPresent: Boolean(valuesFor(tags, "og:url")),
    siteName: valuesFor(tags, "og:site_name", "application-name") || new URL(finalUrl).hostname.replace(/^www\./, ""),
    twitterCard: valuesFor(tags, "twitter:card").toLowerCase(),
    twitterCardPresent: Boolean(tags.has("twitter:card")),
    twitterSite: valuesFor(tags, "twitter:site") || undefined,
    twitterCreator: valuesFor(tags, "twitter:creator") || undefined,
    favicon: resolveReference(rawFavicon, finalUrl),
    faviconPresent: Boolean(rawFavicon),
    canonicalUrl: resolveReference(rawCanonical, finalUrl),
    ogUrl: resolveReference(valuesFor(tags, "og:url"), finalUrl),
    themeColor: valuesFor(tags, "theme-color") || undefined,
    author: valuesFor(tags, "author") || undefined,
    type: valuesFor(tags, "og:type"),
    locale: valuesFor(tags, "og:locale") || undefined,
  };
}

export function applyImageChecks(metadata: OgMetadata, checks: SocialImageCheck[]): OgMetadata {
  const byUrl = new Map(checks.map((check) => [check.url, check]));
  const images = metadata.images.map((image) => byUrl.get(image.url) ?? image);
  const primary = images.find((image) => image.status === "valid") ?? images[0];
  return {
    ...metadata,
    images,
    image: primary?.status === "valid" ? primary.finalUrl ?? primary.url : "",
    imageWidth: primary?.width ?? null,
    imageHeight: primary?.height ?? null,
  };
}

