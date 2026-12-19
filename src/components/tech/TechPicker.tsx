"use client";

import { useMemo, useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import AppNav from "@/components/desk/AppNav";
import { dayLabel, displayName, slotLabel } from "@/components/pass/ui";

export interface Mission {
  clientRef: string;
  planifId: string;
  clientName: string;
  city: string;
  tech: string;
  date: string;
  slot: string;
  machine: string;
  priority: string;
  hero: boolean;
}

export default function TechPicker({ missions }: { missions: Mission[] }) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? missions.filter((m) => `${m.tech} ${m.clientName} ${m.city} ${m.planifId}`.toLowerCase().includes(s)) : missions;
  }, [q, missions]);

  return (
    <div className="min-h-dvh bg-[#F3F5F7] text-[#142231]">
      <AppNav />
      <main className="mx-auto flex max-w-[720px] flex-col gap-4 px-4 py-5">
        <div>
          <h1 className="font-display text-2xl font-bold">Espace technicien</h1>
          <p className="text-sm text-[#4A5866]">
            En vrai, chaque technicien reçoit le lien de sa mission par SMS. Ici, choisissez une mission du planning du 1er au 5 décembre.
          </p>
        </div>
        <label className="flex min-h-12 items-center gap-2 rounded-xl border border-[#D9DFE5] bg-white px-3">
          <Search size={18} className="text-[#4A5866]" aria-hidden="true" />
          <span className="sr-only">Chercher une mission</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Technicien, client, ville, PLAN-…" className="w-full bg-transparent text-[15px] outline-none" />
        </label>
        <ul className="flex flex-col overflow-hidden rounded-2xl border border-[#D9DFE5] bg-white">
          {list.map((m) => (
            <li key={m.planifId} className="border-t border-[#E7EBEF] first:border-t-0">
              <a href={`/tech/${encodeURIComponent(m.clientRef)}/${encodeURIComponent(m.planifId)}`} className="flex items-center gap-3 px-4 py-3 text-[#142231] no-underline hover:bg-[#F3F5F7]">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-semibold">{m.tech}</span>
                    {m.priority === "P1" && <span className="rounded-full bg-[#FFF1E6] px-2 py-0.5 text-xs font-semibold text-[#9A3A08]">Urgent</span>}
                    {m.hero && <span className="rounded-full bg-[#E6F0FA] px-2 py-0.5 text-xs font-semibold text-[#08467F]">Cas de démo</span>}
                  </div>
                  <div className="text-[13px] text-[#3E4C59]">
                    {displayName(m.clientName)}, {m.city} · {m.machine}
                  </div>
                  <div className="text-xs text-[#4A5866] first-letter:uppercase">
                    {dayLabel(m.date)}, {slotLabel(m.slot)} · {m.planifId}
                  </div>
                </div>
                <ChevronRight size={18} className="flex-none text-[#8C99A6]" aria-hidden="true" />
              </a>
            </li>
          ))}
          {list.length === 0 && <li className="px-4 py-3 text-sm text-[#4A5866]">Aucune mission trouvée.</li>}
        </ul>
      </main>
    </div>
  );
}
