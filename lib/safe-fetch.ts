import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";

export type PublicAddress = { address: string; family: 4 | 6 };
export type SafeResponse = {
  url: string;
  status: number;
  headers: Record<string, string | undefined>;
  body: Buffer;
};

export type SafeFetchCode = "invalid_url" | "blocked" | "dns" | "timeout" | "too_large" | "redirect" | "upstream";

export class SafeFetchError extends Error {
  constructor(public readonly code: SafeFetchCode, message: string, public readonly statusCode?: number) {
    super(message);
    this.name = "SafeFetchError";
  }
}

function ipv4Number(address: string): number | null {
  const parts = address.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return null;
  return (((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0);
}

function inIpv4Range(address: number, base: string, prefix: number) {
  const baseNumber = ipv4Number(base);
  if (baseNumber === null) return false;
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return (address & mask) === (baseNumber & mask);
}

function ipv6Words(address: string): number[] | null {
  if (address.includes("%")) return null;
  const lower = address.toLowerCase();
  const ipv4Tail = lower.match(/(?:^|:)(\d{1,3}(?:\.\d{1,3}){3})$/);
  let input = lower;
  if (ipv4Tail) {
    const numeric = ipv4Number(ipv4Tail[1]);
    if (numeric === null) return null;
    const replacement = `${((numeric >>> 16) & 0xffff).toString(16)}:${(numeric & 0xffff).toString(16)}`;
    input = `${lower.slice(0, -ipv4Tail[1].length)}${replacement}`;
  }

  const halves = input.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - left.length - right.length;
  if ((halves.length === 1 && missing !== 0) || (halves.length === 2 && missing < 1)) return null;
  const parts = [...left, ...Array(missing).fill("0"), ...right];
  if (parts.length !== 8 || parts.some((part) => !/^[0-9a-f]{1,4}$/.test(part))) return null;
  return parts.map((part) => Number.parseInt(part, 16));
}

export function isPublicIpAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) {
    const numeric = ipv4Number(address);
    if (numeric === null) return false;
    const nonPublicRanges: Array<[string, number]> = [
      ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
      ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
      ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24],
      ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
    ];
    return !nonPublicRanges.some(([base, prefix]) => inIpv4Range(numeric, base, prefix));
  }

  if (family !== 6) return false;
  const words = ipv6Words(address);
  if (!words) return false;
  // Only global-unicast space is permitted. Exclude protocol, documentation,
  // transition, and special-purpose allocations within that range as well.
  if ((words[0] & 0xe000) !== 0x2000) return false; // 2000::/3
  if (words[0] === 0x2001 && words[1] <= 0x01ff) return false; // 2001::/23
  if (words[0] === 0x2001 && words[1] === 0x0db8) return false; // documentation
  if (words[0] === 0x2002) return false; // 6to4
  if (words[0] === 0x3fff && (words[1] & 0xf000) === 0) return false; // documentation
  return true;
}

export function normalizeHttpUrl(input: string, baseUrl?: string): URL {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 2048 || (!baseUrl && (trimmed.startsWith("/") || trimmed.startsWith("#")))) {
    throw new SafeFetchError("invalid_url", "Enter a complete public website URL.");
  }

  const scheme = trimmed.match(/^([a-z][a-z\d+.-]*):/i)?.[1]?.toLowerCase();
  if (scheme && scheme !== "http" && scheme !== "https") {
    throw new SafeFetchError("invalid_url", "Only HTTP and HTTPS URLs are supported.");
  }

  let parsed: URL;
  try {
    parsed = baseUrl && !scheme
      ? new URL(trimmed, baseUrl)
      : new URL(scheme ? trimmed : `https://${trimmed}`, baseUrl);
  } catch {
    throw new SafeFetchError("invalid_url", "Enter a valid website URL, such as https://example.com.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new SafeFetchError("invalid_url", "Only HTTP and HTTPS URLs are supported.");
  }
  if (!parsed.hostname || parsed.username || parsed.password) {
    throw new SafeFetchError("invalid_url", "URLs must include a hostname and cannot contain credentials.");
  }
  const expectedPort = parsed.protocol === "https:" ? "443" : "80";
  if (parsed.port && parsed.port !== expectedPort) {
    throw new SafeFetchError("invalid_url", "Custom ports are not supported. Use the standard HTTP or HTTPS port.");
  }
  parsed.hash = "";
  return parsed;
}

export async function resolvePublicAddresses(hostname: string): Promise<PublicAddress[]> {
  const normalizedHost = hostname.replace(/^\[|\]$/g, "");
  if (isIP(normalizedHost)) {
    if (!isPublicIpAddress(normalizedHost)) throw new SafeFetchError("blocked", "This URL points to a non-public network address.");
    return [{ address: normalizedHost, family: isIP(normalizedHost) as 4 | 6 }];
  }

  let addresses: Array<{ address: string; family: number }>;
  try {
    addresses = await lookup(normalizedHost, { all: true, verbatim: true });
  } catch {
    throw new SafeFetchError("dns", "The website hostname could not be resolved.");
  }
  if (!addresses.length) throw new SafeFetchError("dns", "The website hostname could not be resolved.");
  if (addresses.some((entry) => !isPublicIpAddress(entry.address))) {
    throw new SafeFetchError("blocked", "This URL resolves to a non-public network address.");
  }
  return addresses.map(({ address, family }) => ({ address, family: family as 4 | 6 }));
}

async function requestPinned(url: URL, address: PublicAddress, maxBytes: number, timeoutMs: number): Promise<SafeResponse> {
  const client = url.protocol === "https:" ? httpsRequest : httpRequest;
  return new Promise((resolve, reject) => {
    let settled = false;
    const finishError = (error: Error) => {
      if (settled) return;
      settled = true;
      reject(error);
    };

    const request = client({
      protocol: url.protocol,
      hostname: address.address,
      family: address.family,
      port: url.port || (url.protocol === "https:" ? 443 : 80),
      path: `${url.pathname}${url.search}`,
      method: "GET",
      headers: {
        Host: url.host,
        "User-Agent": "OGInspector/1.0 (+https://og-inspector.local)",
        Accept: "text/html,application/xhtml+xml,image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        "Accept-Encoding": "identity",
      },
      ...(url.protocol === "https:" && !isIP(url.hostname.replace(/^\[|\]$/g, ""))
        ? { servername: url.hostname }
        : {}),
      signal: AbortSignal.timeout(timeoutMs),
      maxHeaderSize: 16 * 1024,
    }, (response) => {
      const contentLength = Number(response.headers["content-length"]);
      if (Number.isFinite(contentLength) && contentLength > maxBytes) {
        const sizeError = new SafeFetchError("too_large", "The remote response exceeds the allowed size.");
        finishError(sizeError);
        request.destroy(sizeError);
        return;
      }

      let size = 0;
      const chunks: Buffer[] = [];
      response.on("data", (chunk: Buffer | string) => {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        size += buffer.length;
        if (size > maxBytes) {
          const sizeError = new SafeFetchError("too_large", "The remote response exceeds the allowed size.");
          finishError(sizeError);
          request.destroy(sizeError);
          return;
        }
        chunks.push(buffer);
      });
      response.on("error", (error) => finishError(error instanceof SafeFetchError ? error : new SafeFetchError("upstream", "The remote response ended unexpectedly.")));
      response.on("end", () => {
        if (settled) return;
        settled = true;
        const headers: Record<string, string | undefined> = {};
        for (const [key, value] of Object.entries(response.headers)) {
          headers[key.toLowerCase()] = Array.isArray(value) ? value.join(", ") : value;
        }
        resolve({ url: url.href, status: response.statusCode ?? 502, headers, body: Buffer.concat(chunks, size) });
      });
    });

    request.setTimeout(timeoutMs, () => request.destroy(new SafeFetchError("timeout", "The remote website took too long to respond.")));
    request.on("error", (error) => {
      if (error instanceof SafeFetchError) return finishError(error);
      if ((error as NodeJS.ErrnoException).name === "AbortError" || (error as NodeJS.ErrnoException).code === "ABORT_ERR") {
        return finishError(new SafeFetchError("timeout", "The remote website took too long to respond."));
      }
      finishError(new SafeFetchError("upstream", "The remote website could not be reached."));
    });
    request.end();
  });
}

export type SafeFetchOptions = {
  maxBytes?: number;
  timeoutMs?: number;
  maxRedirects?: number;
  resolveHost?: typeof resolvePublicAddresses;
  request?: typeof requestPinned;
};

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

export async function fetchPublicResource(input: string, options: SafeFetchOptions = {}): Promise<SafeResponse> {
  const maxBytes = options.maxBytes ?? 2 * 1024 * 1024;
  const timeoutMs = options.timeoutMs ?? 10_000;
  const maxRedirects = options.maxRedirects ?? 5;
  const resolveHost = options.resolveHost ?? resolvePublicAddresses;
  const sendRequest = options.request ?? requestPinned;
  const deadline = Date.now() + timeoutMs;
  let url = normalizeHttpUrl(input);
  const visited = new Set<string>();

  for (let redirectCount = 0; ; redirectCount += 1) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) throw new SafeFetchError("timeout", "The remote website took too long to respond.");
    if (visited.has(url.href)) throw new SafeFetchError("redirect", "The website returned a redirect loop.");
    visited.add(url.href);
    const host = url.hostname.replace(/^\[|\]$/g, "");
    const addresses = await resolveHost(host);
    const remainingAfterDnsMs = deadline - Date.now();
    if (remainingAfterDnsMs <= 0) throw new SafeFetchError("timeout", "The remote website took too long to respond.");
    const response = await sendRequest(url, addresses[0], maxBytes, remainingAfterDnsMs);
    if (response.body.byteLength > maxBytes) throw new SafeFetchError("too_large", "The remote response exceeds the allowed size.");

    if (REDIRECT_STATUSES.has(response.status)) {
      const location = response.headers.location;
      if (!location) throw new SafeFetchError("redirect", "The website returned an invalid redirect.");
      if (redirectCount >= maxRedirects) throw new SafeFetchError("redirect", "The website redirected too many times.");
      url = normalizeHttpUrl(location, url.href);
      continue;
    }
    if (response.status < 200 || response.status >= 300) {
      throw new SafeFetchError("upstream", `The remote website returned HTTP ${response.status}.`, response.status);
    }
    const encoding = response.headers["content-encoding"]?.toLowerCase();
    if (encoding && encoding !== "identity") throw new SafeFetchError("upstream", "The remote website returned an unsupported compressed response.");
    return { ...response, url: url.href };
  }
}
