// Ilustraciones sin fondo para el banner de cada categoría (usan los colores del tema, así se ven bien en oscuro y en claro).
type Kind = "consolas" | "tablets" | "relojes" | "audifonos";

const body = { fill: "url(#ba-body)", stroke: "var(--muted-foreground)", strokeWidth: 3 } as const;
const dark = { fill: "var(--background)", stroke: "var(--muted-foreground)", strokeWidth: 2 } as const;

function Defs() {
  return <defs>
    <linearGradient id="ba-body" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style={{ stopColor: "var(--secondary)" }} />
      <stop offset="1" style={{ stopColor: "var(--card)" }} />
    </linearGradient>
    <linearGradient id="ba-screen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--primary) 45%, var(--background))" }} />
      <stop offset="1" style={{ stopColor: "var(--background)" }} />
    </linearGradient>
  </defs>;
}

function Console() {
  return <>
    <path {...body} d="M185 118C215 96 262 102 300 102s85-6 115 16c45 4 100 128 100 190 0 44-52 54-72 22-17-27-33-48-66-48H223c-33 0-49 21-66 48-20 32-72 22-72-22 0-62 55-186 100-190Z" />
    <circle {...dark} cx="190" cy="175" r="32" /><circle fill="var(--card)" cx="190" cy="175" r="18" />
    <circle {...dark} cx="340" cy="250" r="32" /><circle fill="var(--card)" cx="340" cy="250" r="18" />
    <path {...dark} d="M243 222h18v18h18v18h-18v18h-18v-18h-18v-18h18z" transform="translate(-14 -10)" />
    <circle fill="var(--primary)" cx="410" cy="132" r="14" />
    <circle {...dark} cx="438" cy="162" r="14" /><circle {...dark} cx="382" cy="162" r="14" /><circle {...dark} cx="410" cy="192" r="14" />
    <rect {...dark} x="270" y="168" width="22" height="10" rx="5" /><rect {...dark} x="308" y="168" width="22" height="10" rx="5" />
    <circle fill="var(--primary)" cx="300" cy="140" r="9" />
  </>;
}

function TabletArt() {
  return <>
    <rect {...body} x="130" y="50" width="250" height="380" rx="30" />
    <rect fill="url(#ba-screen)" stroke="var(--border)" strokeWidth={2} x="146" y="68" width="218" height="344" rx="16" />
    <rect fill="var(--primary)" x="168" y="96" width="90" height="12" rx="6" />
    <rect fill="var(--foreground)" opacity={0.35} x="168" y="120" width="150" height="8" rx="4" />
    <rect fill="var(--foreground)" opacity={0.2} x="168" y="138" width="120" height="8" rx="4" />
    <rect fill="var(--card)" opacity={0.85} x="168" y="172" width="80" height="80" rx="12" /><rect fill="var(--card)" opacity={0.85} x="262" y="172" width="80" height="80" rx="12" />
    <rect fill="var(--card)" opacity={0.85} x="168" y="268" width="174" height="110" rx="12" />
    <path stroke="var(--primary)" strokeWidth={5} strokeLinecap="round" fill="none" d="M184 350c24-40 40 6 62-24s34 12 54-20 26 4 40-8" />
    <circle fill="var(--muted-foreground)" cx="255" cy="59" r="3.5" />
    <g transform="rotate(14 410 240)"><rect {...body} x="398" y="130" width="16" height="230" rx="8" /><rect fill="var(--primary)" x="398" y="130" width="16" height="30" rx="8" /><path fill="var(--muted-foreground)" d="M398 360h16l-8 22z" /></g>
  </>;
}

function WatchArt() {
  return <>
    <path {...body} d="M185 20h130l12 120H173z" /><path {...body} d="M173 360h154l-12 120H185z" />
    <rect {...body} x="150" y="130" width="200" height="240" rx="56" />
    <rect fill="var(--primary)" x="346" y="215" width="20" height="46" rx="8" /><rect {...dark} x="346" y="285" width="12" height="36" rx="6" />
    <rect fill="var(--background)" stroke="var(--border)" strokeWidth={2} x="166" y="146" width="168" height="208" rx="44" />
    <g fill="none" strokeLinecap="round" strokeWidth={11}>
      <circle cx="250" cy="250" r="62" stroke="var(--muted)" /><circle cx="250" cy="250" r="62" stroke="var(--primary)" strokeDasharray="280 400" transform="rotate(-90 250 250)" />
      <circle cx="250" cy="250" r="42" stroke="var(--muted)" /><circle cx="250" cy="250" r="42" stroke="var(--foreground)" strokeDasharray="170 400" transform="rotate(-90 250 250)" />
    </g>
    <text x="250" y="259" textAnchor="middle" fontSize="24" fontWeight="700" fill="var(--foreground)" fontFamily="system-ui, sans-serif">10:09</text>
  </>;
}

function HeadphonesArt() {
  return <>
    <path fill="none" stroke="var(--muted-foreground)" strokeWidth={34} strokeLinecap="round" d="M110 300V250C110 130 170 70 250 70s140 60 140 180v50" />
    <path fill="none" stroke="url(#ba-body)" strokeWidth={26} strokeLinecap="round" d="M110 300V250C110 130 170 70 250 70s140 60 140 180v50" />
    <rect {...body} x="68" y="250" width="86" height="160" rx="40" /><rect {...body} x="346" y="250" width="86" height="160" rx="40" />
    <rect fill="var(--primary)" x="94" y="286" width="34" height="88" rx="17" /><rect fill="var(--primary)" x="372" y="286" width="34" height="88" rx="17" />
    <rect {...dark} x="150" y="276" width="22" height="108" rx="11" /><rect {...dark} x="328" y="276" width="22" height="108" rx="11" />
  </>;
}

const views: Record<Kind, { box: string; node: React.ReactNode; label: string }> = {
  consolas: { box: "0 0 600 400", node: <Console />, label: "Control de consola" },
  tablets: { box: "40 20 480 440", node: <TabletArt />, label: "Tablet con lápiz" },
  relojes: { box: "100 0 300 500", node: <WatchArt />, label: "Reloj inteligente" },
  audifonos: { box: "40 40 420 400", node: <HeadphonesArt />, label: "Audífonos" },
};

export function BannerArt({ kind, className }: { kind: Kind; className?: string }) {
  const v = views[kind];
  return <svg role="img" aria-label={v.label} viewBox={v.box} preserveAspectRatio="xMaxYMax meet" className={className}><Defs />{v.node}</svg>;
}
