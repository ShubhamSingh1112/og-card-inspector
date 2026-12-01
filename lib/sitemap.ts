import * as cheerio from "cheerio";
import { fetchPublicResource, normalizeHttpUrl, SafeFetchError } from "@/lib/safe-fetch";

export const MAX_SITEMAP_DOCUMENTS = 3;
export const MAX_SITEMAP_BYTES = 1024 * 1024;
export const MAX_DISCOVERED_PAGES = 2000;
export const MAX_SCAN_SELECTION = 100;

export class SitemapError extends Error {
  constructor(
    public readonly code: "not_found" | "invalid_sitemap" | "too_many_documents" | "too_many_pages" | "wrong_origin",
    message: string,
  ) {
    super(message);
    this.name = "SitemapError";
  }
}

export type ParsedSitemap = {
  kind: "urlset" | "index";
  pages: string[];
  childSitemaps: string[];
  skippedExternal: boolean;
  truncated: boolean;
};

function sameOriginUrl(value: string, baseUrl: string, allowedOrigin: string): string | null {
  try {
    const url = normalizeHttpUrl(value, baseUrl);
    return url.origin === allowedOrigin ? url.href : null;
  } catch {
    return null;
  }
}

export function parseSitemapXml(xml: string, sourceUrl: string, allowedOrigin: string, pageLimit = MAX_DISCOVERED_PAGES): ParsedSitemap {
  const $ = cheerio.load(xml, { xmlMode: true });
  const isIndex = $("sitemapindex").length > 0;
  const isUrlSet = $("urlset").length > 0;
  if (!isIndex && !isUrlSet) {
    throw new SitemapError("invalid_sitemap", "The document is not a supported sitemap URL set or sitemap index.");
  }

  const pages: string[] = [];
  const childSitemaps: string[] = [];
  const seenPages = new Set<string>();
  const seenSitemaps = new Set<string>();
  let skippedExternal = false;
  let truncated = false;
  const selector = isIndex ? "sitemap > loc" : "url > loc";
  $(selector).each((_index, element) => {
    const raw = $(element).text().trim();
    if (!raw) return;
    const safeUrl = sameOriginUrl(raw, sourceUrl, allowedOrigin);
    if (!safeUrl) {
      skippedExternal = true;
      return;
    }
    const destination = isIndex ? childSitemaps : pages;
    const seen = isIndex ? seenSitemaps : seenPages;
    if (seen.has(safeUrl)) return;
    seen.add(safeUrl);
    if (!isIndex && pages.length >= pageLimit) {
      truncated = true;
      return;
    }
    destination.push(safeUrl);
  });

  return { kind: isIndex ? "index" : "urlset", pages, childSitemaps, skippedExternal, truncated };
}

export function sitemapUrlsFromRobots(robotsText: string, robotsUrl: string, allowedOrigin: string): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const line of robotsText.split(/\r?\n/)) {
    const match = line.match(/^\s*sitemap\s*:\s*(.*?)\s*$/i);
    if (!match?.[1]) continue;
    const safeUrl = sameOriginUrl(match[1], robotsUrl, allowedOrigin);
    if (!safeUrl || seen.has(safeUrl)) continue;
    seen.add(safeUrl);
    result.push(safeUrl);
    if (result.length >= MAX_SITEMAP_DOCUMENTS) break;
  }
  return result;
}

async function fetchSitemapText(url: string, allowedOrigin: string): Promise<{ url: string; text: string }> {
  const response = await fetchPublicResource(url, { maxBytes: MAX_SITEMAP_BYTES, timeoutMs: 2_000, maxRedirects: 3 });
  const finalUrl = normalizeHttpUrl(response.url);
  if (finalUrl.origin !== allowedOrigin) throw new SitemapError("wrong_origin", "The sitemap redirected to a different hostname and was skipped.");
  const contentType = (response.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
  if (!contentType.includes("xml") && contentType !== "text/plain") {
    throw new SitemapError("invalid_sitemap", "The sitemap URL did not return an XML document.");
  }
  return { url: finalUrl.href, text: response.body.toString("utf8") };
}

export type SitemapDiscovery = {
  origin: string;
  sourceSitemaps: string[];
  pages: string[];
  discoveredCount: number;
  truncated: boolean;
  warnings: string[];
};

export async function discoverSitemap(input: string): Promise<SitemapDiscovery> {
  const startUrl = normalizeHttpUrl(input);
  const origin = startUrl.origin;
  const isRobotsFile = /\/robots\.txt$/i.test(startUrl.pathname);
  const isSitemapFile = /\.xml$/i.test(startUrl.pathname);
  let initialSitemaps: string[] = [];

  if (isSitemapFile) {
    initialSitemaps = [startUrl.href];
  } else {
    const robotsUrl = isRobotsFile ? startUrl.href : new URL("/robots.txt", origin).href;
    try {
      const robots = await fetchPublicResource(robotsUrl, { maxBytes: 256 * 1024, timeoutMs: 2_000, maxRedirects: 2 });
      const finalRobots = normalizeHttpUrl(robots.url);
      if (finalRobots.origin !== origin) throw new SitemapError("wrong_origin", "The robots.txt file redirected to a different hostname.");
      initialSitemaps = sitemapUrlsFromRobots(robots.body.toString("utf8"), finalRobots.href, origin);
    } catch (error) {
      if (error instanceof SitemapError) throw error;
      if (error instanceof SafeFetchError && ["blocked", "invalid_url", "too_large"].includes(error.code)) throw error;
    }
    if (initialSitemaps.length === 0) initialSitemaps = [new URL("/sitemap.xml", origin).href];
  }

  const queue = [...initialSitemaps];
  const pages: string[] = [];
  const seenPages = new Set<string>();
  const seenDocuments = new Set<string>();
  const sourceSitemaps: string[] = [];
  const warnings: string[] = [];
  let truncated = false;
  let skippedExternal = false;

  for (let documentsFetched = 0; queue.length > 0 && documentsFetched < MAX_SITEMAP_DOCUMENTS && pages.length < MAX_DISCOVERED_PAGES;) {
    const sitemapUrl = queue.shift()!;
    if (seenDocuments.has(sitemapUrl)) continue;
    seenDocuments.add(sitemapUrl);
    documentsFetched += 1;
    try {
      const document = await fetchSitemapText(sitemapUrl, origin);
      const parsed = parseSitemapXml(document.text, document.url, origin, MAX_DISCOVERED_PAGES - pages.length);
      sourceSitemaps.push(document.url);
      skippedExternal ||= parsed.skippedExternal;
      truncated ||= parsed.truncated;
      for (const page of parsed.pages) {
        if (!seenPages.has(page)) {
          seenPages.add(page);
          pages.push(page);
          if (pages.length >= MAX_DISCOVERED_PAGES) break;
        }
      }
      for (const child of parsed.childSitemaps) {
        if (!seenDocuments.has(child) && !queue.includes(child) && queue.length + documentsFetched < MAX_SITEMAP_DOCUMENTS) queue.push(child);
        else if (!seenDocuments.has(child) && !queue.includes(child)) truncated = true;
      }
    } catch (error) {
      if (sourceSitemaps.length === 0) throw error;
      warnings.push("One linked sitemap could not be read; results from the other sitemap files are included.");
    }
  }

  if (queue.length > 0) truncated = true;
  if (skippedExternal) warnings.push("Sitemap entries on a different hostname were skipped for safety.");
  if (truncated) warnings.push("The sitemap result was capped to keep discovery bounded.");
  if (pages.length === 0) throw new SitemapError("not_found", "No same-host page URLs were found. Check the sitemap URL and try again.");

  return {
    origin,
    sourceSitemaps,
    pages,
    discoveredCount: pages.length,
    truncated,
    warnings,
  };
}
