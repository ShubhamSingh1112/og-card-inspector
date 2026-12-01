"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { AlertCircle, ArrowRight, Check, Download, LoaderCircle, Search, Square, StopCircle } from "lucide-react";
import { evaluateMetaHealth } from "@/lib/health-score";
import type { OgMetadata } from "@/types";

type DiscoveredSitemap = {
  pages: string[];
  discoveredCount: number;
  truncated: boolean;
  warnings: string[];
  dailyLimit: number;
  inspectionsRemaining: number;
  maxScanPages: number;
  discoveryInspectionCost: number;
  sourceSitemaps: string[];
};

type ScanResult = {
  url: string;
  status: "pending" | "scanning" | "complete" | "failed" | "skipped";
  metadata?: OgMetadata;
  error?: string;
};

type Filter = "all" | "missing-title" | "missing-image" | "invalid" | "failed";

function isOgMetadata(value: unknown): value is OgMetadata {
  if (!value || typeof value !== "object") return false;
  const metadata = value as Record<string, unknown>;
  return typeof metadata.url === "string" && typeof metadata.title === "string" &&
    typeof metadata.description === "string" && typeof metadata.image === "string" &&
    typeof metadata.finalUrl === "string" && Array.isArray(metadata.images) &&
    Array.isArray(metadata.duplicateTags) && Array.isArray(metadata.observedTags) &&
    typeof metadata.siteName === "string" && typeof metadata.twitterCard === "string";
}

function imageSummary(metadata: OgMetadata) {
  if (!metadata.images.length) return "Missing";
  const valid = metadata.images.find((image) => image.status === "valid");
  if (valid) return `Valid${valid.width && valid.height ? ` · ${valid.width}×${valid.height}` : ""}`;
  return metadata.images[0].status.replaceAll("-", " ");
}

function issueSummary(metadata: OgMetadata) {
  const issues = evaluateMetaHealth(metadata).issues;
  const critical = issues.filter((issue) => issue.severity === "critical").length;
  const warnings = issues.filter((issue) => issue.severity === "warning").length;
  if (critical === 0 && warnings === 0) return "No high-severity issues";
  return [critical ? `${critical} critical` : "", warnings ? `${warnings} warnings` : ""].filter(Boolean).join(" · ");
}

function rowMatchesFilter(result: ScanResult, filter: Filter) {
  if (filter === "all") return true;
  if (filter === "failed") return result.status === "failed" || result.status === "skipped";
  if (!result.metadata || result.status !== "complete") return false;
  if (filter === "missing-title") return !result.metadata.ogTitlePresent;
  if (filter === "missing-image") return !result.metadata.images.some((image) => image.status === "valid");
  return evaluateMetaHealth(result.metadata).issues.some((issue) => issue.severity === "critical" || issue.severity === "warning");
}

function csvCell(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

function downloadCsv(results: ScanResult[]) {
  const header = ["URL", "Title", "Description", "OG image", "Image status", "Metadata issues", "Inspection status", "Error"];
  const rows = results.map((result) => [
    result.url,
    result.metadata?.title ?? "",
    result.metadata?.description ?? "",
    result.metadata?.image ?? "",
    result.metadata ? imageSummary(result.metadata) : "",
    result.metadata ? issueSummary(result.metadata) : "",
    result.status,
    result.error ?? "",
  ]);
  const csv = [header, ...rows].map((row) => row.map((cell) => csvCell(cell)).join(",")).join("\r\n");
  const blobUrl = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = blobUrl;
  anchor.download = "og-inspector-sitemap-scan.csv";
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

export function SitemapScanner() {
  const [inputUrl, setInputUrl] = useState("");
  const [search, setSearch] = useState("");
  const [sitemap, setSitemap] = useState<DiscoveredSitemap | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [results, setResults] = useState<ScanResult[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [discovering, setDiscovering] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const cancelRequested = useRef(false);

  const visiblePages = useMemo(() => {
    if (!sitemap) return [];
    return sitemap.pages.filter((url) => url.toLowerCase().includes(search.trim().toLowerCase())).slice(0, 100);
  }, [sitemap, search]);

  const filteredResults = useMemo(() => results.filter((result) => rowMatchesFilter(result, filter)), [results, filter]);

  const discover = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!inputUrl.trim() || discovering || scanning) return;
    setDiscovering(true);
    setError("");
    setNotice("");
    setSitemap(null);
    setSelected([]);
    setResults([]);
    setProgress(0);
    try {
      const response = await fetch(`/api/sitemap/discover?url=${encodeURIComponent(inputUrl.trim())}`, { cache: "no-store" });
      const payload = await response.json() as { success?: boolean; error?: string; data?: DiscoveredSitemap };
      if (!response.ok || payload.success !== true || !payload.data || !Array.isArray(payload.data.pages)) {
        throw new Error(payload.error || "The sitemap could not be discovered.");
      }
      const data = payload.data;
      setSitemap(data);
      setSelected(data.pages.slice(0, Math.min(data.maxScanPages, 20)));
      setNotice(`${data.truncated ? "At least " : ""}${data.discoveredCount.toLocaleString()} same-host page${data.discoveredCount === 1 ? "" : "s"} found. Discovery used 1 inspection; each page scan uses 1 more.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The sitemap could not be discovered.");
    } finally {
      setDiscovering(false);
    }
  };

  const togglePage = (url: string) => {
    setSelected((current) => {
      if (current.includes(url)) return current.filter((selectedUrl) => selectedUrl !== url);
      if (sitemap && current.length >= sitemap.maxScanPages) return current;
      return [...current, url];
    });
  };

  const selectVisible = () => {
    if (!sitemap) return;
    const room = Math.max(0, sitemap.maxScanPages - selected.length);
    const additions = visiblePages.filter((url) => !selected.includes(url)).slice(0, room);
    setSelected((current) => [...current, ...additions]);
  };

  const stopScan = () => {
    cancelRequested.current = true;
    abortRef.current?.abort();
    setNotice("Scan stopped. Results gathered so far are preserved.");
  };

  const scanSelected = async () => {
    if (!sitemap || selected.length === 0 || scanning) return;
    const scanUrls = selected.slice(0, sitemap.maxScanPages);
    const nextResults: ScanResult[] = scanUrls.map((url) => ({ url, status: "pending" }));
    setResults(nextResults);
    setScanning(true);
    setProgress(0);
    setError("");
    setNotice("");
    cancelRequested.current = false;

    let completed = 0;
    let stoppedEarly = false;
    for (let index = 0; index < scanUrls.length; index += 1) {
      const url = scanUrls[index];
      if (cancelRequested.current || abortRef.current?.signal.aborted) {
        stoppedEarly = true;
        setResults((current) => current.map((result) => result.status === "pending" ? { ...result, status: "skipped" } : result));
        break;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      setResults((current) => current.map((result) => result.url === url ? { ...result, status: "scanning" } : result));
      try {
        const response = await fetch(`/api/scrape?url=${encodeURIComponent(url)}`, { signal: controller.signal, cache: "no-store" });
        const payload = await response.json() as { success?: boolean; code?: string; error?: string; data?: unknown };
        if (response.status === 429 && payload.code === "daily_inspection_limit") {
          stoppedEarly = true;
          setError(payload.error || "The daily inspection limit has been reached.");
          setResults((current) => current.map((result) => result.url === url || result.status === "pending" ? { ...result, status: "skipped", error: result.url === url ? payload.error : undefined } : result));
          break;
        }
        if (response.status === 503) {
          stoppedEarly = true;
          setError(payload.error || "Usage limits are temporarily unavailable.");
          setResults((current) => current.map((result) => result.status === "pending" ? { ...result, status: "skipped" } : result));
          break;
        }
        if (!response.ok || payload.success !== true || !isOgMetadata(payload.data)) {
          setResults((current) => current.map((result) => result.url === url ? { ...result, status: "failed", error: payload.error || "The page could not be inspected." } : result));
        } else {
          setResults((current) => current.map((result) => result.url === url ? { ...result, status: "complete", metadata: payload.data as OgMetadata } : result));
        }
      } catch (caught) {
        if (controller.signal.aborted) {
          stoppedEarly = true;
          setResults((current) => current.map((result) => result.status === "scanning" || result.status === "pending" ? { ...result, status: "skipped" } : result));
          break;
        }
        setResults((current) => current.map((result) => result.url === url ? { ...result, status: "failed", error: caught instanceof Error ? caught.message : "Network request failed." } : result));
      } finally {
        abortRef.current = null;
      }

      completed += 1;
      setProgress(completed);
    }

    setScanning(false);
    abortRef.current = null;
    if (completed > 0 && !stoppedEarly) setNotice(`Finished ${completed} of ${scanUrls.length} selected page checks.`);
  };

  const scannedCount = results.filter((result) => result.status === "complete" || result.status === "failed").length;

  return (
    <div className="sitemap-scanner">
      <form className="sitemap-discover-form" onSubmit={(event) => void discover(event)}>
        <label htmlFor="sitemap-url">Website or sitemap URL</label>
        <div className="sitemap-url-field">
          <Search size={18} aria-hidden="true" />
          <input id="sitemap-url" type="url" inputMode="url" autoComplete="url" required value={inputUrl} onChange={(event) => setInputUrl(event.target.value)} placeholder="https://example.com or https://example.com/sitemap.xml" disabled={discovering || scanning} />
          <button className="primary-button" type="submit" disabled={!inputUrl.trim() || discovering || scanning}>
            {discovering ? <LoaderCircle size={16} className="animate-spin" /> : <ArrowRight size={16} />}
            {discovering ? "Finding pages" : "Find pages"}
          </button>
        </div>
        <p className="sitemap-form-help">We follow robots.txt or a sitemap index, then list same-host pages. Discovery uses 1 daily inspection. Each page you scan uses 1 more.</p>
      </form>

      {error && <div className="sitemap-message sitemap-message-error" role="alert"><AlertCircle size={17} /><span>{error}</span></div>}
      {notice && <div className="sitemap-message" role="status"><Check size={17} /><span>{notice}</span></div>}

      {sitemap && (
        <section className="sitemap-discovery" aria-labelledby="sitemap-results-title">
          <div className="sitemap-section-heading">
            <div><p className="eyebrow">DISCOVERY COMPLETE</p><h2 id="sitemap-results-title">{sitemap.truncated ? "At least " : ""}{sitemap.discoveredCount.toLocaleString()} pages found</h2><p>Daily inspection limit: {sitemap.dailyLimit}. Available after discovery: {sitemap.inspectionsRemaining}.</p></div>
            <div className="sitemap-scan-actions">
              {scanning ? <button className="secondary-button" type="button" onClick={stopScan}><StopCircle size={15} /> Stop scan</button> : <button className="primary-button" type="button" disabled={!selected.length || sitemap.maxScanPages === 0} onClick={() => void scanSelected()}><ArrowRight size={15} /> Scan {selected.length} page{selected.length === 1 ? "" : "s"}</button>}
            </div>
          </div>

          {sitemap.warnings.map((warning) => <p className="sitemap-warning" key={warning}><AlertCircle size={14} />{warning}</p>)}
          {sitemap.truncated && <p className="sitemap-warning"><AlertCircle size={14} />Discovery is capped at 2,000 same-host pages and three sitemap documents.</p>}

          <div className="sitemap-selection-tools">
            <label htmlFor="sitemap-page-filter">Filter discovered URLs</label>
            <input id="sitemap-page-filter" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search URL paths" />
            <button className="text-button" type="button" onClick={selectVisible} disabled={selected.length >= sitemap.maxScanPages || !visiblePages.length}><Check size={14} /> Select visible</button>
            <button className="text-button" type="button" onClick={() => setSelected([])} disabled={!selected.length}><Square size={14} /> Clear selection</button>
            <span>{selected.length} selected · max {sitemap.maxScanPages} this scan</span>
          </div>

          <ul className="sitemap-page-list" aria-label="Discovered pages">
            {visiblePages.map((url) => (
              <li key={url}>
                <label><input type="checkbox" checked={selected.includes(url)} disabled={(!selected.includes(url) && selected.length >= sitemap.maxScanPages) || scanning} onChange={() => togglePage(url)} /><span>{url}</span></label>
              </li>
            ))}
            {visiblePages.length === 0 && <li className="sitemap-empty">No URLs match this filter.</li>}
            {sitemap.pages.filter((url) => url.toLowerCase().includes(search.trim().toLowerCase())).length > visiblePages.length && <li className="sitemap-empty">Showing the first 100 matches. Refine your filter to reach other pages.</li>}
          </ul>

          {(scanning || progress > 0) && (
            <div className="sitemap-progress" role="status">
              <span>{scanning ? `Scanning ${Math.min(progress + 1, selected.length)} of ${selected.length}` : `Scanned ${scannedCount} page${scannedCount === 1 ? "" : "s"}`}</span>
              <progress max={selected.length || 1} value={progress} />
              <span>{progress}/{selected.length}</span>
            </div>
          )}

          {results.length > 0 && (
            <div className="sitemap-report">
              <div className="sitemap-report-heading">
                <div><p className="eyebrow">SCAN REPORT</p><h3>Page-by-page findings</h3></div>
                <div className="sitemap-report-actions">
                  <label htmlFor="sitemap-result-filter">Filter</label>
                  <select id="sitemap-result-filter" value={filter} onChange={(event) => setFilter(event.target.value as Filter)}>
                    <option value="all">All results</option><option value="missing-title">Missing OG title</option><option value="missing-image">Missing/invalid image</option><option value="invalid">Metadata issues</option><option value="failed">Failed or skipped</option>
                  </select>
                  <button className="secondary-button" type="button" onClick={() => downloadCsv(results)}><Download size={15} /> Export CSV</button>
                </div>
              </div>
              <div className="sitemap-table-scroll">
                <table className="sitemap-results-table">
                  <thead><tr><th>Page</th><th>Title</th><th>Description</th><th>OG image</th><th>Issues</th><th>Status</th></tr></thead>
                  <tbody>
                    {filteredResults.map((result) => (
                      <tr key={result.url}>
                        <td><a href={`/?url=${encodeURIComponent(result.url)}`} target="_blank" rel="noreferrer">{result.url}</a></td>
                        <td>{result.metadata?.title || (result.status === "complete" ? "Missing" : "—")}</td>
                        <td>{result.metadata?.description || (result.status === "complete" ? "Missing" : result.error || "—")}</td>
                        <td>{result.metadata ? imageSummary(result.metadata) : "—"}</td>
                        <td>{result.metadata ? issueSummary(result.metadata) : "—"}</td>
                        <td><span className={`sitemap-status sitemap-status-${result.status}`}>{result.status === "complete" ? "Complete" : result.status === "scanning" ? "Scanning" : result.status === "pending" ? "Waiting" : result.status === "failed" ? "Failed" : "Skipped"}</span></td>
                      </tr>
                    ))}
                    {filteredResults.length === 0 && <tr><td colSpan={6} className="sitemap-empty">No results match this filter.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
