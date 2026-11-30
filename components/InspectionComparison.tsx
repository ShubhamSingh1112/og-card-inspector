import { compareInspections } from "@/lib/inspection-compare";
import type { HealthReport, OgMetadata } from "@/types";

export function InspectionComparison({ before, beforeReport, after, afterReport }: { before: OgMetadata; beforeReport: HealthReport; after: OgMetadata; afterReport: HealthReport }) {
  const comparison = compareInspections(before, beforeReport, after, afterReport);
  const changed = comparison.fields.filter(([, a, b]) => a !== b);
  return <section className="comparison-card" aria-labelledby="comparison-title"><div className="comparison-header"><div><p className="eyebrow">REINSPECTION</p><h2 id="comparison-title">Before and after</h2></div><strong className={comparison.scoreDelta > 0 ? "delta-up" : comparison.scoreDelta < 0 ? "delta-down" : ""}>{comparison.scoreDelta > 0 ? "+" : ""}{comparison.scoreDelta} points</strong></div>
    <p className="comparison-scores">Previous score <b>{beforeReport.score}</b> <span>→</span> Current score <b>{afterReport.score}</b></p>
    {changed.length ? <div className="comparison-fields">{changed.map(([label, oldValue, newValue]) => <div key={label}><strong>{label}</strong><span>{oldValue || "Not detected"}</span><span>{newValue || "Not detected"}</span></div>)}</div> : <p>No tracked metadata values changed.</p>}
    <div className="comparison-issues"><span>Issues resolved: {comparison.resolved.length ? comparison.resolved.join(", ") : "none"}</span><span>New issues: {comparison.added.length ? comparison.added.join(", ") : "none"}</span></div>
  </section>;
}
