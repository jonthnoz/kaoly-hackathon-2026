"use client";

import { Clock, MapPin, Package, Volume2, Wrench } from "lucide-react";
import type { LiveActionRecord } from "@/lib/types";
import { speakFr } from "./api";

type Brief = NonNullable<LiveActionRecord["techBrief"]>;

/** Fiche de départ du technicien : 4 lignes + Écouter. Le détail SMS reste replié. */
export default function BriefCard({ brief, dark = false }: { brief: Brief; dark?: boolean }) {
  const muted = dark ? "text-[#A9C7C0]" : "text-[#4A5866]";
  const rows = brief.card
    ? [
        { Icon: Clock, label: "Quand", value: brief.card.quand },
        { Icon: MapPin, label: "Où", value: brief.card.ou },
        { Icon: Wrench, label: "Quoi", value: brief.card.quoi },
        { Icon: Package, label: "À prendre", value: brief.card.prendre },
      ]
    : null;

  return (
    <div className="flex flex-col gap-2.5">
      {rows ? (
        <dl className={`flex flex-col gap-2 rounded-xl p-3 ${dark ? "bg-[#2B4C4F]" : "bg-[#F3F5F7]"}`}>
          {rows.map(({ Icon, label, value }) => (
            <div key={label} className="flex gap-2.5">
              <Icon size={18} className={`mt-0.5 flex-none ${muted}`} aria-hidden="true" />
              <div className="min-w-0">
                <dt className={`text-xs font-semibold ${muted}`}>{label}</dt>
                <dd className="text-[15px] font-semibold leading-snug">{value}</dd>
              </div>
            </div>
          ))}
        </dl>
      ) : (
        <p className={`rounded-xl p-3 text-sm leading-relaxed ${dark ? "bg-[#2B4C4F]" : "bg-[#F3F5F7]"}`}>{brief.voiceScriptFr}</p>
      )}
      <button
        onClick={() => speakFr(brief.voiceScriptFr)}
        className={`flex min-h-11 items-center justify-center gap-2 rounded-xl font-semibold ${
          dark ? "bg-white text-[#142231]" : "border border-[#D9DFE5] bg-white text-[#142231]"
        }`}
      >
        <Volume2 size={18} aria-hidden="true" /> Écouter le message vocal
      </button>
      <details className={`text-xs ${muted}`}>
        <summary className="cursor-pointer">Voir le message complet</summary>
        <p className="mt-1 whitespace-pre-line leading-relaxed">{brief.smsText}</p>
      </details>
    </div>
  );
}
