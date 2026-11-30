"use client";

import { useMemo, useState } from "react";
import { Check, Copy, RefreshCw, ShieldCheck, WandSparkles } from "lucide-react";
import { buildFixOutput, createFixValues, getFixBasis, getIndividualSnippet, OPEN_GRAPH_TYPES, type FixField, type FixValues } from "@/lib/fix-output";
import type { OgMetadata } from "@/types";

const fields: { key: FixField; label: string; placeholder?: string }[] = [
  { key: "title", label: "Title" }, { key: "description", label: "Description" },
  { key: "image", label: "Social image URL", placeholder: "https://…" }, { key: "url", label: "og:url", placeholder: "https://…" },
  { key: "canonical", label: "Canonical URL", placeholder: "https://…" },
];

export function FixGuide({ metadata, onReinspect }: { metadata: OgMetadata; onReinspect: () => void }) {
  const initial = useMemo(() => createFixValues(metadata), [metadata]);
  const [values, setValues] = useState<FixValues>(initial);
  const [format, setFormat] = useState<"next" | "html">("next");
  const [copied, setCopied] = useState<string | null>(null);
  const [copyError, setCopyError] = useState("");
  const output = buildFixOutput(values);
  const code = format === "next" ? output.next : output.html || "<!-- Add verified values above to generate tags. -->";
  const write = async (key: string, text: string) => {
    setCopyError("");
    try { await navigator.clipboard.writeText(text); setCopied(key); window.setTimeout(() => setCopied(null), 1600); }
    catch { setCopyError("Clipboard access failed. Select and copy the snippet manually."); }
  };
  const update = <K extends FixField>(key: K, value: FixValues[K]) => setValues((current) => ({ ...current, [key]: value }));
  const reset = () => setValues(createFixValues(metadata));
  return <section className="fix-guide" aria-labelledby="fix-guide-title">
    <div className="fix-guide-heading"><div><p className="eyebrow"><WandSparkles size={14}/> PAGE-SPECIFIC FIX GUIDE</p><h3 id="fix-guide-title">Build accurate social metadata</h3><p>Values are grounded in this inspection. Review and edit them before adding anything to your page.</p></div><ShieldCheck size={25} aria-hidden="true"/></div>
    <div className="fix-fields">
      {fields.map(({ key, label, placeholder }) => {
        const basis = getFixBasis(key, metadata); const edited = values[key] !== initial[key];
        return <div className="fix-field" key={key}><label htmlFor={`fix-${key}`}>{label}</label><input id={`fix-${key}`} value={values[key]} placeholder={placeholder} onChange={(event) => update(key, event.target.value)} />
          <small className={`fix-provenance ${edited ? "is-edited" : `is-${basis.kind}`}`}>{edited ? "Edited by you." : basis.detail}</small>
          <button type="button" className="fix-copy-field" disabled={!getIndividualSnippet(key, values)} onClick={() => void write(key, getIndividualSnippet(key, values))}>{copied === key ? <Check size={13}/> : <Copy size={13}/>} Copy {label} tag</button>
        </div>;
      })}
      <div className="fix-field"><label htmlFor="fix-type">Open Graph type</label><select id="fix-type" value={values.type} onChange={(e) => update("type", e.target.value)}><option value="">Not set</option>{OPEN_GRAPH_TYPES.map((type) => <option key={type}>{type}</option>)}</select><small className="fix-provenance">{values.type !== initial.type ? "Edited by you; confirm it fits the page." : getFixBasis("type", metadata).detail}</small><button type="button" className="fix-copy-field" disabled={!values.type} onClick={() => void write("type", getIndividualSnippet("type", values))}>{copied === "type" ? <Check size={13}/> : <Copy size={13}/>} Copy type tag</button></div>
      <div className="fix-field"><label htmlFor="fix-twitter">X card type</label><select id="fix-twitter" value={values.twitterCard} onChange={(e) => update("twitterCard", e.target.value as FixValues["twitterCard"])}><option value="">Not set</option><option value="summary">summary</option><option value="summary_large_image">summary_large_image</option></select><small className="fix-provenance">{values.twitterCard !== initial.twitterCard ? "Edited by you; confirm it fits the page." : getFixBasis("twitterCard", metadata).detail}</small><button type="button" className="fix-copy-field" disabled={!values.twitterCard} onClick={() => void write("twitterCard", getIndividualSnippet("twitterCard", values))}>{copied === "twitterCard" ? <Check size={13}/> : <Copy size={13}/>} Copy X card tag</button></div>
    </div>
    {output.invalidUrls.length > 0 && <p className="fix-validation" role="alert">Use an absolute http:// or https:// URL for: {output.invalidUrls.join(", ")}.</p>}
    <div className="fix-output-header"><div><h4>Implementation snippet</h4><p>Supported examples: Next.js App Router and plain HTML.</p></div><div className="fix-tabs"><button type="button" aria-pressed={format === "next"} onClick={() => setFormat("next")}>Next.js</button><button type="button" aria-pressed={format === "html"} onClick={() => setFormat("html")}>HTML</button></div></div>
    <pre className="fix-code"><code>{code}</code></pre>
    <div className="fix-actions"><button type="button" className="secondary-button" disabled={output.invalidUrls.length > 0 || !output.html} onClick={() => void write("combined", format === "next" ? output.next : output.html)}>{copied === "combined" ? <Check size={14}/> : <Copy size={14}/>} {copied === "combined" ? "Copied" : "Copy combined snippet"}</button><button type="button" className="text-button" onClick={reset}>Reset to detected values</button><button type="button" className="secondary-button" onClick={onReinspect}><RefreshCw size={14}/> Re-inspect and compare</button></div>
    {copyError && <p role="alert" className="lead-error">{copyError}</p>}
  </section>;
}
