"use client";

import { useState, type CSSProperties, type ChangeEvent } from "react";
import Image from "next/image";
import { ArrowDownToLine, Check, Clipboard, Palette, RotateCcw, X } from "lucide-react";

const themes = {
  aurora: { label: "Aurora", background: "#101925", accent: "#9FFFCB", glow: "#2D7A70", text: "#F4F7F4", muted: "#A4B3B0" },
  sunset: { label: "Afterglow", background: "#2B1A27", accent: "#FFB36A", glow: "#B34E5B", text: "#FFF5ED", muted: "#D4B7B1" },
  paper: { label: "Studio paper", background: "#F2EDE4", accent: "#D8523C", glow: "#E9C6AA", text: "#22211E", muted: "#6E6961" },
} as const;
const templates = { editorial: "Editorial", type: "Type study", signal: "Signal" } as const;
type ThemeKey = keyof typeof themes;
type TemplateKey = keyof typeof templates;

function wrapText(context: CanvasRenderingContext2D, value: string, maxWidth: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of value.trim().split(/\s+/).filter(Boolean)) {
    const pieces: string[] = [];
    let piece = "";
    for (const character of word) {
      if (piece && context.measureText(piece + character).width > maxWidth) { pieces.push(piece); piece = character; }
      else piece += character;
    }
    if (piece) pieces.push(piece);
    for (const part of pieces) {
      const next = line ? `${line} ${part}` : part;
      if (line && context.measureText(next).width > maxWidth) { lines.push(line); line = part; }
      else line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function fittedLines(context: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number, baseSize: number, family: string) {
  let size = baseSize;
  let lines: string[] = [];
  while (size > baseSize * .64) {
    context.font = `600 ${size}px ${family}`;
    lines = wrapText(context, text, maxWidth);
    if (lines.length <= maxLines) break;
    size -= 2;
  }
  lines = lines.slice(0, maxLines);
  if (lines.length && wrapText(context, text, maxWidth).length > maxLines) {
    let last = lines[lines.length - 1];
    while (last && context.measureText(`${last}…`).width > maxWidth) last = [...last].slice(0, -1).join("");
    lines[lines.length - 1] = `${last}…`;
  }
  return { lines, size };
}

function absoluteHttps(value: string) {
  try {
    const parsed = new URL(value.trim());
    return value.trim().startsWith("https://") && parsed.protocol === "https:" && Boolean(parsed.hostname) && !parsed.username && !parsed.password;
  } catch { return false; }
}

function escapeAttribute(value: string) {
  return value.replace(/[&"<>]/g, (character) => ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[character] ?? character);
}

export function OgImageMaker({ initialTitle = "", initialDescription = "", initialBrand = "" }: { initialTitle?: string; initialDescription?: string; initialBrand?: string }) {
  const [title, setTitle] = useState(initialTitle || "Make your first impression unforgettable.");
  const [description, setDescription] = useState(initialDescription || "A little more clarity. A lot more curiosity.");
  const [domain, setDomain] = useState(initialBrand || "yourbrand.com");
  const [theme, setTheme] = useState<ThemeKey>("aurora");
  const [template, setTemplate] = useState<TemplateKey>("editorial");
  const [logo, setLogo] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [downloaded, setDownloaded] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [error, setError] = useState("");
  const colors = themes[theme];

  const handleLogo = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setError("Choose a PNG, JPEG or WebP logo under 2 MB."); event.target.value = ""; return;
    }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === "string") { setLogo(reader.result); setError(""); } };
    reader.onerror = () => setError("The logo file could not be read.");
    reader.readAsDataURL(file);
  };

  const downloadImage = async () => {
    if (downloading) return;
    setError(""); setDownloaded(false); setDownloading(true);
    try {
      const canvas = document.createElement("canvas"); canvas.width = 1200; canvas.height = 630;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas rendering is unavailable in this browser.");
      context.fillStyle = colors.background; context.fillRect(0, 0, 1200, 630);
      if (template !== "type") {
        const glow = context.createRadialGradient(930, 190, 12, 930, 190, 510);
        glow.addColorStop(0, `${colors.glow}CC`); glow.addColorStop(1, `${colors.background}00`);
        context.fillStyle = glow; context.fillRect(420, 0, 780, 630);
      }
      if (template === "editorial") {
        context.strokeStyle = `${colors.text}0B`; context.lineWidth = 1;
        for (let x = 40; x < 1200; x += 36) { context.beginPath(); context.moveTo(x, 0); context.lineTo(x, 630); context.stroke(); }
        for (let y = 24; y < 630; y += 36) { context.beginPath(); context.moveTo(0, y); context.lineTo(1200, y); context.stroke(); }
      } else if (template === "signal") {
        context.fillStyle = colors.accent; context.fillRect(0, 0, 18, 630);
        context.fillStyle = `${colors.accent}22`; context.fillRect(840, 0, 360, 630);
      }
      context.fillStyle = colors.accent; context.beginPath(); context.roundRect(78, 77, 13, 13, 4); context.fill();
      if (logo) {
        const logoImage = document.createElement("img");
        await new Promise<void>((resolve, reject) => { logoImage.onload = () => resolve(); logoImage.onerror = () => reject(new Error("The logo could not be decoded for the download.")); logoImage.src = logo; });
        const ratio = Math.min(38 / logoImage.width, 38 / logoImage.height);
        context.drawImage(logoImage, 78, 62, logoImage.width * ratio, logoImage.height * ratio);
        context.fillStyle = colors.text; context.font = "600 22px Arial"; context.fillText(domain || "yourbrand.com", 128, 91, 600);
      } else {
        context.fillStyle = colors.text; context.font = "600 22px Arial"; context.fillText(domain || "yourbrand.com", 104, 91, 650);
      }
      context.fillStyle = colors.accent; context.font = "700 13px Arial"; context.letterSpacing = "3px";
      context.fillText(template === "signal" ? "A CLEARER SIGNAL" : "A NOTE FROM THE INTERNET", 78, 195); context.letterSpacing = "0px";
      const headline = title.trim() || "Your headline goes here.";
      const titleFit = fittedLines(context, headline, template === "type" ? 990 : 900, 3, template === "type" ? 70 : 64, "Georgia");
      context.fillStyle = colors.text; context.font = `600 ${titleFit.size}px Georgia`;
      titleFit.lines.forEach((line, index) => context.fillText(line, 78, 282 + index * (titleFit.size * 1.15), 990));
      context.fillStyle = colors.muted;
      const descriptionFit = fittedLines(context, description.trim() || "A thoughtful description belongs here.", 850, 2, 26, "Arial");
      context.font = `${descriptionFit.size}px Arial`;
      descriptionFit.lines.forEach((line, index) => context.fillText(line, 80, 520 + index * 35, 850));
      if (template !== "type") {
        context.strokeStyle = `${colors.accent}99`; context.lineWidth = 2; context.beginPath(); context.arc(1080, 484, 30, .2, Math.PI * 1.8); context.stroke();
        context.fillStyle = colors.accent; context.beginPath(); context.arc(1080, 484, 5, 0, Math.PI * 2); context.fill();
      }
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error("The PNG could not be created. Try a different browser.")), "image/png"));
      const objectUrl = URL.createObjectURL(blob); const anchor = document.createElement("a");
      anchor.href = objectUrl; anchor.download = `${(domain || "social-card").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "social-card"}-og-image.png`;
      anchor.style.display = "none"; document.body.append(anchor); anchor.click(); anchor.remove(); window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
      setDownloaded(true); window.setTimeout(() => setDownloaded(false), 2500);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "The image could not be downloaded."); }
    finally { setDownloading(false); }
  };

  const reset = () => { setTitle(initialTitle || "Make your first impression unforgettable."); setDescription(initialDescription || "A little more clarity. A lot more curiosity."); setDomain(initialBrand || "yourbrand.com"); setTheme("aurora"); setTemplate("editorial"); setLogo(""); setImageUrl(""); setError(""); setCopyStatus(""); };
  const imageSnippet = absoluteHttps(imageUrl.trim())
    ? `<meta property="og:image" content="${escapeAttribute(imageUrl.trim())}">\n${title.trim() ? `<meta property="og:title" content="${escapeAttribute(title.trim())}">\n` : ""}${description.trim() ? `<meta property="og:description" content="${escapeAttribute(description.trim())}">` : ""}`.trim()
    : "";
  const copyMetadata = async () => {
    setCopyStatus("");
    try { await navigator.clipboard.writeText(imageSnippet); setCopyStatus("Metadata copied."); }
    catch { setCopyStatus("Copy failed. Select the snippet and copy it manually."); }
  };

  return <div className="maker-layout">
    <div className="maker-controls">
      <div className="maker-control-head"><span className="maker-control-icon"><Palette size={17} /></span><div><strong>Your canvas</strong><span>1200 × 630 · saved as PNG</span></div><button type="button" className="icon-button" onClick={reset} aria-label="Reset design"><RotateCcw size={16} /></button></div>
      <label className="maker-label" htmlFor="og-domain">Brand or website</label><input id="og-domain" className="maker-input" value={domain} maxLength={48} onChange={(event) => setDomain(event.target.value)} />
      <label className="maker-label" htmlFor="og-title">The big idea <span>{title.length}/90</span></label><textarea id="og-title" className="maker-input maker-textarea" value={title} maxLength={90} rows={3} onChange={(event) => { setTitle(event.target.value); setCopyStatus(""); }} />
      <label className="maker-label" htmlFor="og-description">A little context <span>{description.length}/120</span></label><textarea id="og-description" className="maker-input maker-textarea maker-small-textarea" value={description} maxLength={120} rows={2} onChange={(event) => { setDescription(event.target.value); setCopyStatus(""); }} />
      <span className="maker-label">Choose a layout</span><div className="template-picker" role="group" aria-label="Choose an image layout">{(Object.keys(templates) as TemplateKey[]).map((key) => <button type="button" key={key} aria-pressed={template === key} className={`template-choice ${template === key ? "is-selected" : ""}`} onClick={() => setTemplate(key)}><span className={`template-swatch template-swatch-${key}`} /><strong>{templates[key]}</strong><small>{key === "editorial" ? "Fine grid" : key === "type" ? "Type first" : "Bold edge"}</small></button>)}</div>
      <span className="maker-label">Choose a color palette</span><div className="theme-picker" role="group" aria-label="Choose a color theme">{(Object.keys(themes) as ThemeKey[]).map((key) => <button key={key} type="button" className={`theme-choice ${theme === key ? "is-selected" : ""}`} aria-pressed={theme === key} onClick={() => setTheme(key)}><span style={{ background: themes[key].background }}><i style={{ background: themes[key].accent }} /></span>{themes[key].label}</button>)}</div>
      <label className="maker-label" htmlFor="og-logo">Brand logo <span>optional · 2 MB max</span></label><div className="logo-input-row"><input id="og-logo" className="maker-input" type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogo} />{logo && <button type="button" className="icon-button" onClick={() => setLogo("")} aria-label="Remove logo"><X size={15}/></button>}</div>
      <button className="maker-download" type="button" disabled={downloading} onClick={() => void downloadImage()}>{downloaded ? <Check size={17} /> : <ArrowDownToLine size={17} />}{downloading ? "Preparing PNG…" : downloaded ? "Image downloaded" : "Download PNG"}</button>
      <p className="maker-note">Download saves the artwork to your device. It does not upload or host it. Publish it at a publicly accessible HTTPS URL before using it as <code>og:image</code>.</p>
      <div className="maker-publish"><label className="maker-label" htmlFor="og-public-url">Published image URL</label><input id="og-public-url" className="maker-input" type="url" placeholder="https://example.com/social-card.png" value={imageUrl} onChange={(event) => { setImageUrl(event.target.value); setCopyStatus(""); }} /><p className="maker-note">Enter the final public HTTPS URL after you upload the PNG to your site or image host.</p>{imageUrl && !absoluteHttps(imageUrl.trim()) && <p className="maker-error" role="alert">Use an absolute public HTTPS URL.</p>}{imageSnippet && <><pre className="maker-snippet"><code>{imageSnippet}</code></pre><button className="secondary-button maker-copy" type="button" onClick={() => void copyMetadata()}>{copyStatus === "Metadata copied." ? <Check size={14}/> : <Clipboard size={14}/>} Copy updated metadata</button>{copyStatus && <p className="maker-note" role="status">{copyStatus}</p>}</>}</div>
      {error && <p className="maker-error" role="alert">{error}</p>}
    </div>
    <div className="maker-preview-wrap"><div className="maker-preview-top"><span>LIVE PREVIEW · {templates[template].toUpperCase()}</span><span className="preview-ready"><i /> 1200 × 630</span></div>
      <div className={`og-artwork og-artwork-${theme} og-template-${template}`} style={{ "--art-bg": colors.background, "--art-accent": colors.accent, "--art-glow": colors.glow, "--art-text": colors.text, "--art-muted": colors.muted } as CSSProperties}>
        <div className="art-grid"/><div className="art-orbit art-orbit-one"/><div className="art-orbit art-orbit-two"/><div className="art-brand">{logo ? <Image src={logo} alt="Uploaded brand logo preview" width={38} height={38} unoptimized/> : <span className="art-brand-dot"/>}{domain || "yourbrand.com"}</div>
        <div className="art-content"><span className="art-kicker">{template === "signal" ? "A CLEARER SIGNAL" : "A NOTE FROM THE INTERNET"}</span><h2>{title || "Your headline goes here."}</h2><p>{description || "A thoughtful description belongs here."}</p></div><div className="art-spark" aria-hidden="true">✳</div><div className="art-index">01 <span>/</span> 01</div>
      </div><div className="maker-preview-caption"><span>Preview scales to fit your screen</span><span>Open Graph · X · LinkedIn</span></div>
    </div>
  </div>;
}
