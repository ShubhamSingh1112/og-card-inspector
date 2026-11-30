import type { HealthReport, OgMetadata } from "@/types";

export function inspectionKey(value: string) {
  try { const url = new URL(value); url.hash = ""; url.searchParams.delete("v_og"); return url.toString(); }
  catch { return value; }
}

export function compareInspections(before: OgMetadata, beforeReport: HealthReport, after: OgMetadata, afterReport: HealthReport) {
  const oldIssues = new Set(beforeReport.issues.filter((issue) => issue.severity !== "good").map((issue) => issue.id));
  const newIssues = new Set(afterReport.issues.filter((issue) => issue.severity !== "good").map((issue) => issue.id));
  return {
    scoreDelta: afterReport.score - beforeReport.score,
    resolved: [...oldIssues].filter((id) => !newIssues.has(id)),
    added: [...newIssues].filter((id) => !oldIssues.has(id)),
    fields: [
      ["Title", before.title, after.title], ["Description", before.description, after.description],
      ["Social image", before.image, after.image], ["Canonical", before.canonicalUrl ?? "", after.canonicalUrl ?? ""],
      ["og:url", before.ogUrl ?? "", after.ogUrl ?? ""], ["X card", before.twitterCardPresent ? before.twitterCard : "", after.twitterCardPresent ? after.twitterCard : ""],
    ] as const,
  };
}
