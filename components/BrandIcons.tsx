type IconProps = { size?: number; className?: string };

export function BrandGlyph({ size = 24, className }: IconProps) {
  return <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 32 32" fill="none">
    <rect x="2" y="2" width="28" height="28" rx="9" fill="currentColor" />
    <path d="M9 10.5h9.3a4.7 4.7 0 0 1 0 9.4H9v-9.4Zm0 9.4 9.1 3.8" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="23" cy="9" r="2" fill="#FFC66D" />
  </svg>;
}

export function PreviewGlyph({ size = 22, className }: IconProps) {
  return <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect x="2.5" y="3" width="19" height="18" rx="3.5" fill="currentColor" opacity=".08" />
    <rect x="2.5" y="3" width="19" height="18" rx="3.5" stroke="currentColor" strokeWidth="1.4" />
    <path d="M2.8 7.2h18.4" stroke="currentColor" strokeWidth="1.2" opacity=".55" />
    <circle cx="5.5" cy="5.2" r=".7" fill="currentColor" /><circle cx="8" cy="5.2" r=".7" fill="currentColor" opacity=".55" />
    <rect x="5" y="9.5" width="7.8" height="7.2" rx="1.2" fill="currentColor" opacity=".12" />
    <path d="m5.7 15 2.2-2.5 1.7 1.6 1.4-1.2 1.1 1.1v1.6H5.7Z" fill="currentColor" opacity=".68" />
    <path d="M14.6 10.4h4.1m-4.1 2.3h4.1m-4.1 2.3h2.7" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" />
  </svg>;
}

export function SparkleGlyph({ size = 22, className }: IconProps) {
  return <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M4 19.5a8.2 8.2 0 0 1 16.4 0" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" opacity=".65" />
    <path d="m6.4 16.8 1.4 1.4m8.4-1.4-1.4 1.4M12.2 12v2.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M5.3 19.5h13.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="12.2" cy="19.5" r="2.2" fill="currentColor" />
    <path d="m17.8 3 .8 2.4L21 6.2l-2.4.8-.8 2.4L17 7l-2.4-.8 2.4-.8.8-2.4Z" fill="currentColor" />
    <path d="m6 5 .5 1.5L8 7l-1.5.5L6 9l-.5-1.5L4 7l1.5-.5L6 5Z" fill="currentColor" opacity=".6" />
  </svg>;
}

export function ScanGlyph({ size = 22, className }: IconProps) {
  return <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M7.5 3.5H5a1.5 1.5 0 0 0-1.5 1.5v2.5m13-4H19A1.5 1.5 0 0 1 20.5 5v2.5M3.5 16.5V19A1.5 1.5 0 0 0 5 20.5h2.5m13-4V19a1.5 1.5 0 0 1-1.5 1.5h-2.5" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
    <path d="M7.5 8.2h7.8m-7.8 3.2h6m-6 3.2h4.2" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    <circle cx="17.2" cy="16.6" r="3.1" fill="currentColor" fillOpacity=".12" stroke="currentColor" strokeWidth="1.3" />
    <path d="m19.5 18.9 2 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>;
}

export function RefreshPreviewGlyph({ size = 22, className }: IconProps) {
  return <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect x="3" y="4" width="12.5" height="13" rx="2.2" stroke="currentColor" strokeWidth="1.4" />
    <path d="M5.5 13.5 8 10.8l1.8 1.8 1.4-1.3 2 2.2v1.1h-7.7v-1.1Z" fill="currentColor" opacity=".27" />
    <path d="M8 6.5h3.5m-3.5 2h2" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    <path d="M17.8 8.2a5.3 5.3 0 0 1 2.8 4.7m-.1 2.2a5.3 5.3 0 0 1-9.2 2.3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="m18.2 5.8-.4 2.7-2.6-.6m-2.1 9.8-1.9 2 2.7.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

export function SwipeGlyph({ size = 18, className }: IconProps) {
  return <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M8.4 11V6.3a1.35 1.35 0 0 1 2.7 0v4.2-5.8a1.35 1.35 0 0 1 2.7 0v5.1-4.1a1.3 1.3 0 0 1 2.6 0v5.1-2.7a1.3 1.3 0 0 1 2.6 0v6.4c0 3-2.3 5.5-5.3 5.5h-1.8c-1.5 0-2.8-.6-3.8-1.7l-3-3.5a1.5 1.5 0 0 1 2.2-2l1.1 1.1V11Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M3 8.5h3m-1.3-1.3L3.2 8.5l1.5 1.3m16.1-1.3h-3m1.3-1.3 1.5 1.3-1.5 1.3" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" opacity=".7" />
  </svg>;
}
