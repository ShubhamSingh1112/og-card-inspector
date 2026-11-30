"use client";

import { useState, type CSSProperties } from "react";
import { ArrowDownToLine, Check, Palette, RotateCcw } from "lucide-react";

const themes = {
  aurora: { label: "Aurora", background: "#101925", accent: "#9FFFCB", glow: "#2D7A70", text: "#F4F7F4", muted: "#A4B3B0" },
  sunset: { label: "Afterglow", background: "#2B1A27", accent: "#FFB36A", glow: "#B34E5B", text: "#FFF5ED", muted: "#D4B7B1" },
  paper: { label: "Studio paper", background: "#F2EDE4", accent: "#D8523C", glow: "#E9C6AA", text: "#22211E", muted: "#6E6961" },
} as const;

type ThemeKey = keyof typeof themes;

function wrapText(context: CanvasRenderingContext2D, value: string, maxWidth: number) {
  const words = value.trim().split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (context.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export function OgImageMaker() {
  const [title, setTitle] = useState("Make your first impression unforgettable.");
  const [description, setDescription] = useState("A little more clarity. A lot more curiosity.");
  const [domain, setDomain] = useState("yourbrand.com");
  const [theme, setTheme] = useState<ThemeKey>("aurora");
  const [downloaded, setDownloaded] = useState(false);
  const colors = themes[theme];

  const downloadImage = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const context = canvas.getContext("2d");
    if (!context) return;

    context.fillStyle = colors.background;
    context.fillRect(0, 0, 1200, 630);
    const glow = context.createRadialGradient(930, 190, 12, 930, 190, 510);
    glow.addColorStop(0, `${colors.glow}CC`);
    glow.addColorStop(1, `${colors.background}00`);
    context.fillStyle = glow;
    context.fillRect(420, 0, 780, 630);
    context.strokeStyle = `${colors.text}0B`;
    context.lineWidth = 1;
    for (let x = 40; x < 1200; x += 36) { context.beginPath(); context.moveTo(x, 0); context.lineTo(x, 630); context.stroke(); }
    for (let y = 24; y < 630; y += 36) { context.beginPath(); context.moveTo(0, y); context.lineTo(1200, y); context.stroke(); }

    context.fillStyle = colors.accent;
    context.beginPath(); context.roundRect(78, 77, 13, 13, 4); context.fill();
    context.fillStyle = colors.text;
    context.font = "600 22px Arial";
    context.fillText(domain || "yourbrand.com", 104, 91);
    context.fillStyle = colors.accent;
    context.font = "700 13px Arial";
    context.letterSpacing = "3px";
    context.fillText("A NOTE FROM THE INTERNET", 78, 195);
    context.letterSpacing = "0px";
    context.fillStyle = colors.text;
    context.font = "600 64px Georgia";
    const titleLines = wrapText(context, title || "Your headline goes here.", 900).slice(0, 3);
    titleLines.forEach((line, index) => context.fillText(line, 78, 282 + index * 76));
    context.fillStyle = colors.muted;
    context.font = "26px Arial";
    const descriptionLines = wrapText(context, description || "A thoughtful description belongs here.", 850).slice(0, 2);
    descriptionLines.forEach((line, index) => context.fillText(line, 80, 520 + index * 35));
    context.strokeStyle = `${colors.accent}99`;
    context.lineWidth = 2;
    context.beginPath(); context.arc(1080, 484, 30, 0.2, Math.PI * 1.8); context.stroke();
    context.fillStyle = colors.accent;
    context.beginPath(); context.arc(1080, 484, 5, 0, Math.PI * 2); context.fill();

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${(domain || "social-card").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "")}-og-image.png`;
      anchor.click();
      URL.revokeObjectURL(url);
      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 2200);
    }, "image/png");
  };

  const reset = () => { setTitle("Make your first impression unforgettable."); setDescription("A little more clarity. A lot more curiosity."); setDomain("yourbrand.com"); setTheme("aurora"); };

  return (
    <div className="maker-layout">
      <div className="maker-controls">
        <div className="maker-control-head"><span className="maker-control-icon"><Palette size={17} /></span><div><strong>Your canvas</strong><span>1200 × 630 · ready for every share</span></div><button type="button" className="icon-button" onClick={reset} aria-label="Reset design"><RotateCcw size={16} /></button></div>
        <label className="maker-label" htmlFor="og-domain">Brand or website</label>
        <input id="og-domain" className="maker-input" value={domain} maxLength={48} onChange={(event) => setDomain(event.target.value)} />
        <label className="maker-label" htmlFor="og-title">The big idea <span>{title.length}/90</span></label>
        <textarea id="og-title" className="maker-input maker-textarea" value={title} maxLength={90} rows={3} onChange={(event) => setTitle(event.target.value)} />
        <label className="maker-label" htmlFor="og-description">A little context <span>{description.length}/120</span></label>
        <textarea id="og-description" className="maker-input maker-textarea maker-small-textarea" value={description} maxLength={120} rows={2} onChange={(event) => setDescription(event.target.value)} />
        <span className="maker-label">Choose a mood</span>
        <div className="theme-picker" role="group" aria-label="Choose a color theme">
          {(Object.keys(themes) as ThemeKey[]).map((key) => <button key={key} type="button" className={`theme-choice ${theme === key ? "is-selected" : ""}`} aria-pressed={theme === key} onClick={() => setTheme(key)}><span style={{ background: themes[key].background }}><i style={{ background: themes[key].accent }} /></span>{themes[key].label}</button>)}
        </div>
        <button className="maker-download" type="button" onClick={downloadImage}>
          {downloaded ? <Check size={17} /> : <ArrowDownToLine size={17} />}{downloaded ? "Image downloaded" : "Download PNG"}
        </button>
        <p className="maker-note">No account. No watermark. Your artwork stays in this browser.</p>
      </div>
      <div className="maker-preview-wrap">
        <div className="maker-preview-top"><span>LIVE PREVIEW</span><span className="preview-ready"><i /> 1200 × 630</span></div>
        <div className={`og-artwork og-artwork-${theme}`} style={{ "--art-bg": colors.background, "--art-accent": colors.accent, "--art-glow": colors.glow, "--art-text": colors.text, "--art-muted": colors.muted } as CSSProperties}>
          <div className="art-grid" />
          <div className="art-orbit art-orbit-one" /><div className="art-orbit art-orbit-two" />
          <div className="art-brand"><span className="art-brand-dot" />{domain || "yourbrand.com"}</div>
          <div className="art-content"><span className="art-kicker">A NOTE FROM THE INTERNET</span><h2>{title || "Your headline goes here."}</h2><p>{description || "A thoughtful description belongs here."}</p></div>
          <div className="art-spark">✳</div>
          <div className="art-index">01 <span>/</span> 01</div>
        </div>
        <div className="maker-preview-caption"><span>Made for the moment.</span><span>Open Graph · Twitter · LinkedIn</span></div>
      </div>
    </div>
  );
}
