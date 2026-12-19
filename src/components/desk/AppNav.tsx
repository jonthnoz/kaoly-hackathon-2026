"use client";

import Logo from "@/components/Logo";
import { usePathname } from "next/navigation";
import { useWeather } from "./useShared";

const LINKS = [
  { href: "/equipe", label: "Planning SAV" },
  { href: "/equipe/parc", label: "Suivi du parc" },
  { href: "/equipe/techniciens", label: "Suivi techniciens" },
  { href: "/client", label: "Espace client" },
  { href: "/technicien", label: "Espace technicien" },
  { href: "/stage", label: "Présentation" },
];

/** En-tête commun aux pages de l'équipe et aux points d'entrée. */
export default function AppNav() {
  const path = usePathname();
  const weather = useWeather();
  return (
    <header className="bg-[#142231] text-white">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 lg:px-8">
        <a href="/" className="flex items-center gap-2.5 text-white no-underline">
          <Logo size={30} />
          <span className="font-display text-[22px] font-bold">Froid-Pass</span>
          <span className="text-sm text-[#B9C6D3]">Brévane 2.0</span>
        </a>
        <nav aria-label="Espaces" className="flex flex-wrap gap-1 text-[13px]">
          {LINKS.map((l) => {
            const active = path === l.href;
            return (
              <a
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-3 py-1.5 font-medium ${active ? "bg-white text-[#142231]" : "text-[#D5DEE7] hover:bg-[#1E3245]"}`}
              >
                {l.label}
              </a>
            );
          })}
        </nav>
        {weather && (
          <div className="hidden items-center gap-2 text-xs text-[#B9C6D3] xl:flex">
            {weather.cities.map((c) => (
              <span key={c.city}>
                {c.city} {Math.round(c.temperatureC)} °C{c.heatwaveRisk !== "Normal" ? ` · ${c.heatwaveRisk}` : ""}
              </span>
            ))}
            <span className="text-[#8FA1B3]">· {weather.source === "open-meteo-live" ? "météo en direct" : "météo saisonnière"}</span>
          </div>
        )}
      </div>
    </header>
  );
}
