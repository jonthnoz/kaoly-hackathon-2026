/** Logo Froid-Pass : un flocon qui change d'état selon le moment (repos, réflexion IA, en direct, validé, urgence). */
export type LogoState = "idle" | "thinking" | "live" | "done" | "alert";

const BG: Record<LogoState, string> = { idle: "#0A58A8", thinking: "#0A58A8", live: "#0A58A8", done: "#146C3A", alert: "#B4470B" };

export default function Logo({ state = "idle", size = 32, label }: { state?: LogoState; size?: number; label?: string }) {
  const arm = (deg: number) => (
    <g key={deg} transform={`rotate(${deg} 16 16)`}>
      <line x1="16" y1="6" x2="16" y2="26" />
      <polyline points="13,8.5 16,11 19,8.5" />
      <polyline points="13,23.5 16,21 19,23.5" />
    </g>
  );
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`fp-logo fp-logo-${state} flex-none`}
    >
      <rect className="fp-logo-bg" x="0" y="0" width="32" height="32" rx="9" fill={BG[state]} />
      <g className="fp-logo-flake" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {[0, 60, 120].map(arm)}
        <circle cx="16" cy="16" r="1.6" fill="#fff" stroke="none" />
      </g>
    </svg>
  );
}
