import { describe, expect, test } from "bun:test";
import { parseSitemapXml, sitemapUrlsFromRobots } from "../lib/sitemap.ts";

describe("safe sitemap parsing", () => {
  test("extracts same-host page URLs, normalizes fragments, and deduplicates", () => {
    const xml = `<?xml version="1.0"?><urlset>
      <url><loc>https://example.com/</loc></url>
      <url><loc>/docs#intro</loc></url>
      <url><loc>https://example.com/docs</loc></url>
      <url><loc>https://other.example/page</loc></url>
      <url><loc>javascript:alert(1)</loc></url>
    </urlset>`;
    const parsed = parseSitemapXml(xml, "https://example.com/sitemap.xml", "https://example.com");
    expect(parsed.kind).toBe("urlset");
    expect(parsed.pages).toEqual(["https://example.com/", "https://example.com/docs"]);
    expect(parsed.skippedExternal).toBe(true);
    expect(parsed.truncated).toBe(false);
  });

  test("extracts sitemap-index children while keeping them on the same origin", () => {
    const xml = `<sitemapindex><sitemap><loc>/part-a.xml</loc></sitemap><sitemap><loc>https://cdn.example.net/part-b.xml</loc></sitemap></sitemapindex>`;
    const parsed = parseSitemapXml(xml, "https://example.com/sitemap.xml", "https://example.com");
    expect(parsed.kind).toBe("index");
    expect(parsed.childSitemaps).toEqual(["https://example.com/part-a.xml"]);
    expect(parsed.skippedExternal).toBe(true);
  });

  test("caps URL-set results and marks truncated discovery", () => {
    const xml = `<urlset><url><loc>/one</loc></url><url><loc>/two</loc></url><url><loc>/three</loc></url></urlset>`;
    const parsed = parseSitemapXml(xml, "https://example.com/sitemap.xml", "https://example.com", 2);
    expect(parsed.pages).toEqual(["https://example.com/one", "https://example.com/two"]);
    expect(parsed.truncated).toBe(true);
  });

  test("parses and deduplicates robots sitemap directives without accepting another host", () => {
    const robots = `User-agent: *\nSitemap: /sitemap.xml\nSitemap: https://example.com/sitemap.xml\nSitemap: https://other.example/sitemap.xml`;
    expect(sitemapUrlsFromRobots(robots, "https://example.com/robots.txt", "https://example.com"))
      .toEqual(["https://example.com/sitemap.xml"]);
  });

  test("rejects XML documents without a sitemap root", () => {
    expect(() => parseSitemapXml("<html><body>Not a sitemap</body></html>", "https://example.com/sitemap.xml", "https://example.com"))
      .toThrow("not a supported sitemap");
  });
});
