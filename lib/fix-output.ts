import type { OgMetadata } from "@/types";

export const OPEN_GRAPH_TYPES = [
  "article", "book", "music.song", "music.album", "music.playlist", "music.radio_station",
  "profile", "website", "video.tv_show", "video.other", "video.movie", "video.episode",
] as const;

export type FixValues = {
  title: string;
  description: string;
  image: string;
  url: string;
  type: string;
  canonical: string;
  twitterCard: "" | "summary" | "summary_large_image";
};

export type FixField = keyof FixValues;
export type FixBasis = { kind: "detected" | "suggested" | "empty"; detail: string };
export type FixOutput = { html: string; next: string; invalidUrls: FixField[] };

function validAbsoluteHttpUrl(value: string) {
  try {
    const parsed = new URL(value.trim());
    return (parsed.protocol === "http:" || parsed.protocol === "https:") && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

function validType(value: string): value is (typeof OPEN_GRAPH_TYPES)[number] {
  return (OPEN_GRAPH_TYPES as readonly string[]).includes(value);
}

export function createFixValues(metadata: OgMetadata): FixValues {
  const validImage = metadata.images.find((image) => image.status === "valid");
  const card = metadata.twitterCardPresent && ["summary", "summary_large_image"].includes(metadata.twitterCard)
    ? metadata.twitterCard as FixValues["twitterCard"]
    : "";
  return {
    title: metadata.title,
    description: metadata.description,
    image: validImage?.finalUrl ?? validImage?.url ?? "",
    url: metadata.ogUrl || metadata.canonicalUrl || "",
    type: validType(metadata.type ?? "") ? metadata.type ?? "" : "",
    canonical: metadata.canonicalUrl ?? "",
    twitterCard: card,
  };
}

export function getFixBasis(field: FixField, metadata: OgMetadata): FixBasis {
  switch (field) {
    case "title":
      if (metadata.ogTitlePresent) return { kind: "detected", detail: "Detected from og:title." };
      if (metadata.title) return { kind: "suggested", detail: `Suggested from ${metadata.titleSource === "html-title" ? "the HTML title" : "the detected X title"}.` };
      return { kind: "empty", detail: "No page title was found, so no value is suggested." };
    case "description":
      if (metadata.ogDescriptionPresent) return { kind: "detected", detail: "Detected from og:description." };
      if (metadata.description) return { kind: "suggested", detail: `Suggested from the detected ${metadata.descriptionSource} value.` };
      return { kind: "empty", detail: "No page description was found, so no value is suggested." };
    case "image": {
      const validImage = metadata.images.find((image) => image.status === "valid");
      if (!validImage) return { kind: "empty", detail: metadata.images.length ? "No image passed validation; no image URL is suggested." : "No social image URL was found." };
      if (validImage.source.startsWith("og:")) return { kind: "detected", detail: `Detected and verified from ${validImage.source}.` };
      return { kind: "suggested", detail: `Suggested from the verified ${validImage.source} URL.` };
    }
    case "url":
      if (metadata.ogUrlPresent) return { kind: "detected", detail: "Detected from og:url." };
      if (metadata.canonicalPresent && metadata.canonicalUrl) return { kind: "suggested", detail: "Suggested from the detected canonical URL." };
      return { kind: "empty", detail: "No og:url or canonical URL was detected; nothing is prefilled." };
    case "type":
      return metadata.type ? { kind: "detected", detail: "Detected from og:type." } : { kind: "empty", detail: "No og:type was detected. Choose one only if it matches this page." };
    case "canonical":
      return metadata.canonicalPresent && metadata.canonicalUrl
        ? { kind: "detected", detail: "Detected from link[rel=canonical]." }
        : { kind: "empty", detail: "No canonical URL was detected; one is not invented from the inspected URL." };
    case "twitterCard":
      if (["summary", "summary_large_image"].includes(metadata.twitterCard) && metadata.twitterCardPresent) return { kind: "detected", detail: "Detected from twitter:card." };
      if (metadata.twitterCardPresent) return { kind: "empty", detail: `Detected “${metadata.twitterCard || "(empty)"}”; this guide only generates summary and summary_large_image.` };
      return { kind: "empty", detail: "No twitter:card was detected. Choose a type only if it matches the page." };
  }
}

function escapeHtmlAttribute(value: string) {
  return value.replace(/[&"<>]/g, (character) => ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[character] ?? character);
}

function quoteJs(value: string) {
  return JSON.stringify(value);
}

export function buildFixOutput(values: FixValues): FixOutput {
  const invalidUrls: FixField[] = [];
  for (const key of ["image", "url", "canonical"] as const) {
    if (values[key].trim() && !validAbsoluteHttpUrl(values[key])) invalidUrls.push(key);
  }
  const validValue = (key: "image" | "url" | "canonical") => values[key].trim() && validAbsoluteHttpUrl(values[key]) ? values[key].trim() : "";
  const title = values.title.trim();
  const description = values.description.trim();
  const image = validValue("image");
  const url = validValue("url");
  const canonical = validValue("canonical");
  const type = validType(values.type) ? values.type : "";
  const card = values.twitterCard;

  const meta = (attribute: "property" | "name", name: string, value: string) =>
    `<meta ${attribute}="${name}" content="${escapeHtmlAttribute(value)}">`;
  const htmlTags = [
    title ? meta("property", "og:title", title) : "",
    description ? meta("property", "og:description", description) : "",
    image ? meta("property", "og:image", image) : "",
    url ? meta("property", "og:url", url) : "",
    type ? meta("property", "og:type", type) : "",
    canonical ? `<link rel="canonical" href="${escapeHtmlAttribute(canonical)}">` : "",
    card ? meta("name", "twitter:card", card) : "",
    card && title ? meta("name", "twitter:title", title) : "",
    card && description ? meta("name", "twitter:description", description) : "",
    card && image ? meta("name", "twitter:image", image) : "",
    card && url ? meta("name", "twitter:url", url) : "",
  ].filter(Boolean).join("\n");

  const openGraph: Record<string, string | string[]> = {};
  if (title) openGraph.title = title;
  if (description) openGraph.description = description;
  if (image) openGraph.images = [image];
  if (url) openGraph.url = url;
  if (type) openGraph.type = type;

  const twitter: Record<string, string | string[]> = {};
  if (card) twitter.card = card;
  if (title) twitter.title = title;
  if (description) twitter.description = description;
  if (card && image) twitter.images = [image];

  const nextFields = [
    canonical ? `  alternates: { canonical: ${quoteJs(canonical)} },` : "",
    Object.keys(openGraph).length ? `  openGraph: ${JSON.stringify(openGraph, null, 4).replace(/^/gm, "  ").trimStart()},` : "",
    Object.keys(twitter).length ? `  twitter: ${JSON.stringify(twitter, null, 4).replace(/^/gm, "  ").trimStart()},` : "",
  ].filter(Boolean);
  const next = nextFields.length
    ? `import type { Metadata } from "next";\n\nexport const metadata: Metadata = {\n${nextFields.join("\n")}\n};`
    : "// Add metadata values after you have verified them for this page.";

  return { html: htmlTags, next, invalidUrls };
}

export function getIndividualSnippet(field: FixField, values: FixValues) {
  const output = buildFixOutput(values);
  if (output.invalidUrls.includes(field)) return "";
  const lines = output.html.split("\n");
  const names: Record<FixField, string[]> = {
    title: ["og:title", "twitter:title"],
    description: ["og:description", "twitter:description"],
    image: ["og:image", "twitter:image"],
    url: ["og:url", "twitter:url"],
    type: ["og:type"],
    canonical: ["canonical"],
    twitterCard: ["twitter:card"],
  };
  return lines.filter((line) => names[field].some((name) => line.includes(`"${name}"`) || (name === "canonical" && line.includes('rel="canonical"')))).join("\n");
}

