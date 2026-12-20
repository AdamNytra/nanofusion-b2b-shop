// Ilustrační obrázky (vektor). Zobrazí se, dokud správce nenahraje skutečnou fotku.
const INK = "#1C1D1F";
const OR = "#F7A51D";
const G1 = "#ECEAE5";
const G2 = "#D6D3CC";
const G3 = "#9A9BA0";
const W = "#FFFFFF";
const BLUE = "#8EC5E8";
const TILE = "#A8432F";
const MOSS = "#7A9A4A";

function Washer() {
  return (
    <g>
      <rect x="70" y="70" width="110" height="95" rx="14" fill={INK} />
      <rect x="82" y="82" width="86" height="22" rx="6" fill={OR} />
      <circle cx="95" cy="170" r="16" fill={G3} />
      <circle cx="95" cy="170" r="7" fill={INK} />
      <circle cx="160" cy="170" r="16" fill={G3} />
      <circle cx="160" cy="170" r="7" fill={INK} />
      <rect x="150" y="40" width="10" height="34" rx="4" fill={INK} />
      <path d="M180 120 C 220 120, 230 150, 250 150" stroke={INK} strokeWidth="7" fill="none" strokeLinecap="round" />
      <rect x="246" y="138" width="44" height="18" rx="6" fill={INK} />
      <rect x="288" y="144" width="40" height="6" rx="3" fill={G3} />
      <path d="M330 147 L 370 128 M330 147 L 372 147 M330 147 L 370 166" stroke={BLUE} strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}

function Pump() {
  return (
    <g>
      <rect x="70" y="150" width="260" height="20" rx="6" fill={G2} />
      <circle cx="150" cy="110" r="45" fill={INK} />
      <circle cx="150" cy="110" r="20" fill={OR} />
      <rect x="195" y="85" width="100" height="50" rx="10" fill={G3} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={205 + i * 18} y="90" width="6" height="40" rx="3" fill={INK} opacity="0.35" />
      ))}
      <rect x="135" y="40" width="30" height="28" rx="4" fill={INK} />
      <rect x="95" y="100" width="14" height="70" fill={INK} />
    </g>
  );
}

function Sprayer() {
  return (
    <g>
      <rect x="90" y="60" width="90" height="120" rx="20" fill={OR} />
      <rect x="110" y="40" width="50" height="24" rx="6" fill={INK} />
      <rect x="105" y="95" width="60" height="40" rx="6" fill={W} opacity="0.85" />
      <path d="M180 150 C 230 150, 230 100, 270 100" stroke={INK} strokeWidth="7" fill="none" strokeLinecap="round" />
      <rect x="266" y="94" width="70" height="12" rx="5" fill={INK} />
      {[[350, 85], [362, 100], [350, 115], [372, 90], [372, 110]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="5" fill={BLUE} />
      ))}
    </g>
  );
}

function Canister({ label = true }: { label?: boolean }) {
  return (
    <g>
      <path d="M120 70 h120 a14 14 0 0 1 14 14 v96 a14 14 0 0 1 -14 14 h-120 a14 14 0 0 1 -14 -14 v-96 a14 14 0 0 1 14 -14z" fill={W} stroke={INK} strokeWidth="5" />
      <rect x="200" y="46" width="34" height="26" rx="5" fill={OR} />
      <path d="M130 70 v-16 a10 10 0 0 1 10 -10 h40 a10 10 0 0 1 10 10 v16" stroke={INK} strokeWidth="7" fill="none" />
      {label && (
        <>
          <rect x="130" y="110" width="100" height="56" rx="6" fill={INK} />
          <rect x="142" y="124" width="60" height="8" rx="4" fill={OR} />
          <rect x="142" y="142" width="76" height="6" rx="3" fill={G3} />
        </>
      )}
    </g>
  );
}

function Drop() {
  return (
    <g>
      <rect x="60" y="140" width="280" height="40" rx="6" fill={G2} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={62 + i * 40} y="142" width="36" height="36" rx="3" fill={W} />
      ))}
      {[[120, 90, 1], [200, 70, 1.3], [280, 95, 0.9]].map(([x, y, s], i) => (
        <path key={i} transform={`translate(${x} ${y}) scale(${s})`} d="M0 -30 C 14 -10, 20 0, 20 10 a20 20 0 0 1 -40 0 C -20 0, -14 -10, 0 -30z" fill={BLUE} stroke={INK} strokeWidth="3" />
      ))}
    </g>
  );
}

function Paint() {
  return (
    <g>
      <path d="M110 80 h120 l-10 100 h-100z" fill={W} stroke={INK} strokeWidth="5" />
      <ellipse cx="170" cy="80" rx="60" ry="14" fill={TILE} stroke={INK} strokeWidth="5" />
      <rect x="128" y="115" width="84" height="34" rx="5" fill={INK} />
      <rect x="140" y="127" width="44" height="8" rx="4" fill={OR} />
      <rect x="260" y="60" width="26" height="80" rx="6" fill={INK} transform="rotate(25 273 100)" />
      <rect x="250" y="130" width="46" height="40" rx="6" fill={TILE} transform="rotate(25 273 150)" />
    </g>
  );
}

function Accessories() {
  return (
    <g>
      <circle cx="140" cy="105" r="58" fill="none" stroke={INK} strokeWidth="12" />
      <circle cx="140" cy="105" r="36" fill="none" stroke={INK} strokeWidth="10" opacity="0.6" />
      <rect x="128" y="93" width="24" height="24" rx="6" fill={OR} />
      {[OR, G3, INK, W].map((c, i) => (
        <g key={i} transform={`translate(${235 + i * 30} 60)`}>
          <rect width="18" height="70" rx="5" fill={c} stroke={INK} strokeWidth="3" />
          <rect x="5" y="70" width="8" height="18" rx="2" fill={G3} />
        </g>
      ))}
    </g>
  );
}

function Roof() {
  return (
    <g>
      <rect x="0" y="170" width="400" height="30" fill={G2} />
      <rect x="95" y="110" width="210" height="70" fill={W} stroke={INK} strokeWidth="4" />
      <rect x="185" y="135" width="30" height="45" fill={INK} />
      <path d="M70 115 L200 40 L330 115 Z" fill={TILE} stroke={INK} strokeWidth="4" />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${105 + i * 22} ${100 - i * 12} L${295 - i * 22} ${100 - i * 12}`} stroke={INK} strokeWidth="2" opacity="0.35" />
      ))}
      <path d="M200 40 L330 115 L270 115 L200 74 Z" fill={MOSS} opacity="0.55" />
      <circle cx="340" cy="45" r="14" fill={OR} />
    </g>
  );
}

function Facade() {
  return (
    <g>
      <rect x="0" y="180" width="400" height="20" fill={G2} />
      <rect x="110" y="30" width="180" height="150" fill={W} stroke={INK} strokeWidth="4" />
      <rect x="112" y="32" width="88" height="146" fill={MOSS} opacity="0.35" />
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <rect key={`${r}${c}`} x={128 + c * 52} y={46 + r * 42} width="36" height="28" fill={BLUE} stroke={INK} strokeWidth="3" />
        )),
      )}
      <rect x="198" y="28" width="6" height="154" fill={OR} />
    </g>
  );
}

function Paving() {
  return (
    <g>
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3, 4, 5].map((c) => {
          const x = 20 + c * 62 + (r % 2) * 31;
          const dirty = x < 195;
          return <rect key={`${r}${c}`} x={x} y={30 + r * 40} width="58" height="36" rx="3" fill={dirty ? "#8A8478" : W} stroke={INK} strokeWidth="2" />;
        }),
      )}
      <rect x="197" y="22" width="6" height="170" fill={OR} />
    </g>
  );
}

function Hero() {
  return (
    <g>
      <g transform="translate(20 10) scale(0.9)">
        <Roof />
      </g>
      <path d="M0 196 h400" stroke={OR} strokeWidth="8" />
    </g>
  );
}

function TileRoof() {
  return (
    <g>
      <rect x="0" y="0" width="400" height="200" fill={TILE} />
      {Array.from({ length: 7 }).map((_, r) =>
        Array.from({ length: 12 }).map((__, c) => (
          <path key={`${r}-${c}`} d={`M${c * 36 - (r % 2) * 18} ${r * 30 + 10} q18 26 36 0`} fill="none" stroke={INK} strokeWidth="3" opacity="0.45" />
        )),
      )}
      <path d="M0 0 L400 0 L400 40 L0 40 Z" fill={INK} opacity="0.18" />
      <circle cx="350" cy="40" r="16" fill={OR} />
    </g>
  );
}

function MetalRoof() {
  return (
    <g>
      <rect x="0" y="0" width="400" height="200" fill="#4B5257" />
      {Array.from({ length: 11 }).map((_, i) => (
        <g key={i}>
          <rect x={i * 40 + 14} y="0" width="6" height="200" fill="#6E777D" />
          <rect x={i * 40 + 20} y="0" width="2" height="200" fill={INK} opacity="0.5" />
        </g>
      ))}
      <path d="M0 150 L400 120 L400 200 L0 200 Z" fill={INK} opacity="0.12" />
      <circle cx="350" cy="40" r="16" fill={OR} />
    </g>
  );
}

const MAP: Record<string, () => React.ReactNode> = {
  "vysokotlake-cistice": Washer,
  "vt-cistice": Washer,
  cerpadla: Pump,
  "nanaseni-chemie": Sprayer,
  "cistici-chemie": () => <Canister />,
  impregnace: Drop,
  "impregnace-strechy": Roof,
  "impregnace-fasady": Facade,
  "impregnace-dlazby": Paving,
  "impregnace-cistice": () => <Canister />,
  "impregnace-antigraffiti": Facade,
  "barvy-na-strechy": Paint,
  "barvy-taskove": TileRoof,
  "barvy-plechove": MetalRoof,
  prislusenstvi: Accessories,
  strechy: Roof,
  fasady: Facade,
  dlazby: Paving,
  hero: Hero,
};

export default function Illustration({ kind, className, label }: { kind: string; className?: string; label?: string }) {
  const draw = MAP[kind] ?? (() => <Canister label={false} />);
  return (
    <svg viewBox="0 0 400 200" className={className} role="img" aria-label={label ?? "Ilustrační obrázek"} preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="200" fill={kind === "hero" ? "#2B2C2F" : G1} />
      {draw()}
    </svg>
  );
}
