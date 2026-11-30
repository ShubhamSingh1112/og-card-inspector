import { describe, expect, test } from "bun:test";
import { fetchPublicResource, isPublicIpAddress, normalizeHttpUrl, resolvePublicAddresses, SafeFetchError } from "../lib/safe-fetch.ts";

describe("public URL validation", () => {
  test("normalizes a domain and accepts public addresses", () => {
    expect(normalizeHttpUrl("example.com").href).toBe("https://example.com/");
    expect(isPublicIpAddress("8.8.8.8")).toBe(true);
    expect(isPublicIpAddress("2606:4700:4700::1111")).toBe(true);
  });

  test("blocks private, local, reserved, and documentation addresses", () => {
    for (const address of ["127.0.0.1", "10.0.0.1", "172.16.0.1", "192.168.1.1", "100.64.0.1", "169.254.169.254", "::1", "fe80::1", "::ffff:127.0.0.1", "2001:db8::1", "2002::1"]) {
      expect(isPublicIpAddress(address)).toBe(false);
    }
  });

  test("rejects unsupported protocols, credentials, nonstandard ports, and malformed URLs", () => {
    for (const value of ["ftp://example.com", "javascript:alert(1)", "https://user:pass@example.com", "https://example.com:8443", "https:///"]) {
      expect(() => normalizeHttpUrl(value)).toThrow(SafeFetchError);
    }
  });

  test("rejects a hostname when any resolved address is non-public", async () => {
    await expect(resolvePublicAddresses("localhost")).rejects.toMatchObject({ code: "blocked" });
  });
});

describe("bounded public fetch", () => {
  const publicAddress = [{ address: "93.184.216.34", family: 4 }];

  test("follows and reports a safe relative redirect", async () => {
    const calls = [];
    const response = await fetchPublicResource("https://example.test/start", {
      resolveHost: async () => publicAddress,
      request: async (url) => {
        calls.push(url.href);
        if (calls.length === 1) return { url: url.href, status: 302, headers: { location: "/final" }, body: Buffer.alloc(0) };
        return { url: url.href, status: 200, headers: { "content-type": "text/html" }, body: Buffer.from("<title>OK</title>") };
      },
    });
    expect(calls).toEqual(["https://example.test/start", "https://example.test/final"]);
    expect(response.url).toBe("https://example.test/final");
    expect(response.body.toString()).toContain("OK");
  });

  test("checks redirect destinations before making the next request", async () => {
    let requests = 0;
    await expect(fetchPublicResource("https://example.test/start", {
      resolveHost: async (host) => host === "example.test" ? publicAddress : resolvePublicAddresses(host),
      request: async (url) => {
        requests += 1;
        return { url: url.href, status: 302, headers: { location: "http://127.0.0.1/admin" }, body: Buffer.alloc(0) };
      },
    })).rejects.toMatchObject({ code: "blocked" });
    expect(requests).toBe(1);
  });

  test("reports upstream connection errors without exposing transport details", async () => {
    await expect(fetchPublicResource("https://example.test", {
      resolveHost: async () => publicAddress,
      request: async () => { throw new SafeFetchError("upstream", "The remote website could not be reached."); },
    })).rejects.toMatchObject({ code: "upstream", message: "The remote website could not be reached." });
  });

  test("rejects an oversized response before returning it", async () => {
    await expect(fetchPublicResource("https://example.test", {
      maxBytes: 4,
      resolveHost: async () => publicAddress,
      request: async (url) => ({ url: url.href, status: 200, headers: {}, body: Buffer.alloc(5) }),
    })).rejects.toMatchObject({ code: "too_large" });
  });
});
