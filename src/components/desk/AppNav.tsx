"use client";

import Logo from "@/components/Logo";
import DemoTabs from "@/components/nav/DemoTabs";
import { useWeather } from "./useShared";


/** En-tête commun aux pages de l'équipe et aux points d'entrée. */
export default function AppNav() {
  const weather = useWeather();
  return (
    <header className="bg-[#142231] text-white">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 lg:px-8">
        <a href="/" className="flex items-center gap-2.5 text-white no-underline">
          <Logo size={30} />
          <span className="font-display text-[22px] font-bold">Froid-Pass</span>
          <span className="text-sm text-[#B9C6D3]">Brévane 2.0</span>
        </a>
        <DemoTabs />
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
