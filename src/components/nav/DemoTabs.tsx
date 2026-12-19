"use client";

import { usePathname } from "next/navigation";
import { LayoutDashboard, Smartphone, Truck } from "lucide-react";

/** Les 3 écrans de la démo : on navigue entre eux pendant la présentation. Même dossier partout (Épicerie Express, Maxime). */
export const DEMO_CLIENT = "/pass/CLI-15663?tab=visite";
export const DEMO_TECH = "/tech/CLI-15663/PLAN-2026-0007";

const TABS = [
  { href: "/equipe", match: ["/equipe", "/"], label: "Tableau de bord", Icon: LayoutDashboard },
  { href: DEMO_CLIENT, match: ["/pass", "/client"], label: "Client", Icon: Smartphone },
  { href: DEMO_TECH, match: ["/tech"], label: "Technicien", Icon: Truck },
];

export default function DemoTabs({ dark = true }: { dark?: boolean }) {
  const path = usePathname() || "/";
  return (
    <nav data-guide="tabs" aria-label="Écrans de la démo" className={`flex gap-1 rounded-xl p-1 ${dark ? "bg-white/10" : "bg-[#E7EBEF]"}`}>
      {TABS.map(({ href, match, label, Icon }) => {
        const active = match.some((m) => (m === "/" ? path === "/" : path.startsWith(m)));
        return (
          <a
            key={label}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold no-underline transition ${
              active ? "bg-white text-[#142231] shadow-sm" : dark ? "text-[#D5DEE7] hover:bg-white/10" : "text-[#3E4C59] hover:bg-white/70"
            }`}
          >
            <Icon size={15} aria-hidden="true" /> {label}
          </a>
        );
      })}
    </nav>
  );
}
