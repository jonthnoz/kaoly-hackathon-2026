import type { ReactNode } from "react";

export const eur = (n: number, digits = 2) =>
  n.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits }) + " €";

export const eur0 = (n: number) => eur(n, 0);

/** "2026-12-04" -> "vendredi 4 déc." */
export function dayLabel(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso.length <= 10 ? `${iso}T12:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" });
}

/** "2025-07-11..." -> "11/07/2025" */
export function shortDate(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso.length <= 10 ? `${iso}T12:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });
}

/** "08:00-10:00" -> "8 h – 10 h" */
export function slotLabel(slot: string) {
  const m = slot.match(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/);
  if (!m) return slot;
  const f = (h: string, mm: string) => `${Number(h)} h${mm === "00" ? "" : ` ${mm}`}`;
  return `${f(m[1], m[2])} – ${f(m[3], m[4])}`;
}

export const firstName = (full: string) => full.split(" ")[0] || full;

/** Les noms EBP (Lyon) arrivent en MAJUSCULES : on les remet en casse lisible, sans toucher aux sigles courts. */
export function displayName(name: string) {
  if (name !== name.toUpperCase()) return name;
  return name
    .toLowerCase()
    .split(" ")
    .map((w, i) => (/^(ehpad|sarl|sas|ii|iii|iv)$/.test(w) ? w.toUpperCase() : i === 0 || w.length > 3 ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(" ");
}

type Tone = "ok" | "warn" | "info" | "muted";
const toneCls: Record<Tone, string> = {
  ok: "bg-[#E7F5EC] text-[#11592F]",
  warn: "bg-[#FFF1E6] text-[#9A3A08]",
  info: "bg-[#E2F2EC] text-[#165A49]",
  muted: "bg-[#EEF1F4] text-[#3E4C59]",
};

export function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${toneCls[tone]}`}>
      <span className="h-1.5 w-1.5 flex-none rounded-full bg-current" aria-hidden="true" />
      {children}
    </span>
  );
}

export function Card({ children, className = "", "data-guide": guide }: { children: ReactNode; className?: string; "data-guide"?: string }) {
  // Fond et bordure par défaut seulement si l'appelant n'en fournit pas (sinon conflit de classes Tailwind).
  const bg = /(^|\s)bg-/.test(className) ? "" : "bg-white";
  const border = /(^|\s)border-(0|\[)/.test(className) ? "" : "border-[#D6DBDE]";
  return <div data-guide={guide} className={`rounded-xl border p-4 shadow-[0_1px_2px_rgba(16,24,32,0.05)] ${bg} ${border} ${className}`}>{children}</div>;
}

export function Kicker({ children }: { children: ReactNode }) {
  return <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#5B6B78]">{children}</div>;
}

type BtnKind = "primary" | "success" | "warn" | "outline" | "ghost" | "light";
const btnCls: Record<BtnKind, string> = {
  primary: "bg-[#1F7A63] text-white active:bg-[#165A49]",
  success: "bg-[#146C3A] text-white active:bg-[#0F5530]",
  warn: "bg-[#B4470B] text-white active:bg-[#933A09]",
  outline: "border border-[#1F7A63] bg-white text-[#1F7A63]",
  ghost: "border border-[#D9DFE5] bg-white text-[#142231]",
  light: "bg-white text-[#142231]",
};

export function Btn({
  kind = "primary",
  children,
  onClick,
  disabled,
  big,
  type = "button",
}: {
  kind?: BtnKind;
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  big?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 font-semibold transition disabled:opacity-60 ${
        big ? "min-h-16 text-[17px]" : "min-h-12 text-[15px]"
      } ${btnCls[kind]}`}
    >
      {children}
    </button>
  );
}

export function DoneNote({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 rounded-xl bg-[#E7F5EC] px-4 py-3 text-[15px] font-semibold text-[#11592F]">
      <span aria-hidden="true" className="fp-pop">✓</span>
      {children}
    </div>
  );
}

/** Libellés des cas de démo (générés par l'ETL) en mots de tous les jours. */
const TAG_PLAIN: Record<string, string> = { "Relevé HACCP": "Relevé de température", "Plaque F-Gas": "Info gaz à compléter", "Pièce en attente": "Pièce en attente", Planning: "Conflit de planning" };
export const plainTag = (tag: string) => TAG_PLAIN[tag] ?? tag;

/** Sous-titres des cas de démo sans codes internes (matricule, « charge »). */
export function plainHeadline(h: { heroNumber: number; headline: string }) {
  if (h.heroNumber === 3) return h.headline.replace(/^Charge à renseigner sur/, "Info gaz manquante sur");
  if (h.heroNumber === 4) return h.headline.replace(/^E\d+ affecté à (\d+) visites/, "Un technicien prévu sur $1 visites");
  return h.headline;
}
