/** « Glaçon », le guide Froid-Pass : un glaçon technicien aux couleurs de la marque, 5 humeurs. */
export type MascotMood = "idle" | "thinking" | "live" | "done" | "alert";

const INK = "#12303A";

export default function Mascot({ mood = "idle", size = 96, className = "" }: { mood?: MascotMood; size?: number; className?: string }) {
  const warn = mood === "alert";
  const id = `fp-m-${mood}`;
  const limb = warn ? "#8A3A08" : "#155F4D";
  const eyeY = mood === "thinking" ? 58 : 62;
  const eyeX = mood === "thinking" ? 2 : 0;
  return (
    <svg width={size} height={size * 1.15} viewBox="0 -14 130 150" className={`fp-mascot fp-mascot-${mood} ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={warn ? "#FFC48A" : "#7FD1B9"} />
          <stop offset="1" stopColor={warn ? "#B4470B" : "#1F7A63"} />
        </linearGradient>
      </defs>
      {/* antenne flocon */}
      <line x1="60" y1="18" x2="60" y2="4" stroke={limb} strokeWidth="3" />
      <Flake x={60} y={0} r={11} color={warn ? "#B4470B" : "#1F7A63"} className="fp-mascot-antenna" />
      {/* bras */}
      {mood === "done" ? (
        <path d="M18 80l-12-16M102 80l12-16" stroke={limb} strokeWidth="7" strokeLinecap="round" />
      ) : mood === "live" ? (
        <path d="M18 86l-10 8M102 78l14-12" stroke={limb} strokeWidth="7" strokeLinecap="round" className="fp-mascot-wave" />
      ) : (
        <path d="M18 86l-10 10M102 86l10 10" stroke={limb} strokeWidth="7" strokeLinecap="round" />
      )}
      <g className="fp-mascot-body">
        <rect x="16" y="18" width="88" height="88" rx="24" fill={`url(#${id})`} />
        <rect x="26" y="44" width="26" height="10" rx="5" fill="#fff" opacity=".4" />
        {/* casquette */}
        <path d="M16 40V42h88v-2a22 22 0 0 0-22-22H38a22 22 0 0 0-22 22z" fill="#1F3A3D" />
        <rect x="92" y="34" width="22" height="7" rx="3.5" fill="#1F3A3D" />
        <Flake x={60} y={30} r={7} color="#7FD1B9" />
        {/* yeux */}
        {mood === "done" ? (
          <path d="M37 63q7-8 14 0M69 63q7-8 14 0" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
        ) : (
          <g className="fp-mascot-eyes">
            <circle cx={44 + eyeX} cy={eyeY} r={warn ? 7 : 6} fill={INK} />
            <circle cx={76 + eyeX} cy={eyeY} r={warn ? 7 : 6} fill={INK} />
            <circle cx={46 + eyeX} cy={eyeY - 2} r="2" fill="#fff" />
            <circle cx={78 + eyeX} cy={eyeY - 2} r="2" fill="#fff" />
          </g>
        )}
        <circle cx="32" cy="76" r="6" fill="#FF9C8A" opacity=".55" />
        <circle cx="88" cy="76" r="6" fill="#FF9C8A" opacity=".55" />
        {/* bouche */}
        {mood === "idle" && <path d="M50 78q10 8 20 0" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />}
        {mood === "thinking" && <path d="M54 80h12" stroke={INK} strokeWidth="4" strokeLinecap="round" />}
        {mood === "live" && <path d="M48 76q12 12 24 0" fill={INK} />}
        {mood === "done" && <path d="M46 74q14 16 28 0z" fill={INK} />}
        {warn && <ellipse cx="60" cy="81" rx="5" ry="6" fill={INK} />}
        {/* pieds */}
        <rect x="34" y="104" width="16" height="14" rx="5" fill="#1F3A3D" />
        <rect x="70" y="104" width="16" height="14" rx="5" fill="#1F3A3D" />
      </g>
      {mood === "thinking" && (
        <g fill="#1F7A63" className="fp-mascot-dots">
          <circle cx="100" cy="30" r="4" />
          <circle cx="110" cy="18" r="5.5" />
          <circle cx="124" cy="6" r="7" />
        </g>
      )}
      {mood === "live" && (
        <g fill="none" stroke="#1F7A63" strokeWidth="3" strokeLinecap="round" className="fp-mascot-waves">
          <path d="M104 46q8 10 0 20" />
          <path d="M112 40q13 16 0 32" />
        </g>
      )}
      {mood === "done" && <path d="M8 40l4 6 7 1-5 5 1 7-7-3-6 3 1-7-5-5 7-1z" fill="#12603F" className="fp-mascot-star" />}
      {warn && (
        <g fill="#B4470B">
          <rect x="104" y="30" width="6" height="22" rx="3" />
          <circle cx="107" cy="60" r="3.5" />
        </g>
      )}
    </svg>
  );
}

function Flake({ x, y, r, color, className }: { x: number; y: number; r: number; color: string; className?: string }) {
  const k = r / 8;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} stroke={color} strokeWidth={2.2 / Math.max(k, 0.6)} strokeLinecap="round" fill="none" className={className}>
      <path d="M0-8V8M-7-4L7 4M-7 4L7-4M-2.5-6L0-3.5 2.5-6M-2.5 6L0 3.5 2.5 6" />
    </g>
  );
}
