"use client";

import { useEffect, useState } from "react";
import { ChevronRight, QrCode, Search } from "lucide-react";
import type { ClientsSearchResponse, OverviewData } from "@/lib/types";
import AppNav from "@/components/desk/AppNav";
import { displayName } from "./ui";

export default function ClientPicker({ heroes, total }: { heroes: OverviewData["heroes"]; total: number }) {
  const [q, setQ] = useState("");
  const [res, setRes] = useState<ClientsSearchResponse | null>(null);

  useEffect(() => {
    if (!q.trim()) return setRes(null);
    const id = setTimeout(() => {
      fetch(`/api/clients?q=${encodeURIComponent(q.trim())}&limit=12`)
        .then((r) => r.json())
        .then(setRes)
        .catch(() => setRes(null));
    }, 200);
    return () => clearTimeout(id);
  }, [q]);

  const rows = res
    ? res.items.map((c) => ({ ref: c.clientRef, name: c.name, sub: `${c.city} · ${c.clientRef}`, href: `/pass/${encodeURIComponent(c.clientRef)}` }))
    : heroes.map((h) => ({ ref: h.clientRef, name: h.name, sub: h.headline, href: `/pass/${encodeURIComponent(h.clientRef)}?tab=${h.defaultTab}${h.heroNumber === 1 ? "&machine=EQ-156841" : ""}` }));

  return (
    <div className="min-h-dvh bg-[#F3F5F7] text-[#142231]">
      <AppNav />
      <main className="mx-auto flex max-w-[720px] flex-col gap-4 px-4 py-5">
        <div>
          <h1 className="font-display text-2xl font-bold">Espace client</h1>
          <p className="flex items-start gap-1.5 text-sm text-[#4A5866]">
            <QrCode size={16} className="mt-0.5 flex-none" aria-hidden="true" />
            En vrai, le restaurateur scanne le QR collé sur sa machine : pas d'appli, pas de mot de passe. Ici, choisissez un des {total.toLocaleString("fr-FR")} clients.
          </p>
        </div>
        <label className="flex min-h-12 items-center gap-2 rounded-xl border border-[#D9DFE5] bg-white px-3">
          <Search size={18} className="text-[#4A5866]" aria-hidden="true" />
          <span className="sr-only">Chercher un client</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, ville, CLI-…, 411LY…" className="w-full bg-transparent text-[15px] outline-none" />
        </label>
        <div className="text-xs font-semibold uppercase tracking-wide text-[#4A5866]">
          {res ? `${res.totalMatched.toLocaleString("fr-FR")} client(s) trouvé(s)` : "Les 4 cas de démo"}
        </div>
        <ul className="flex flex-col overflow-hidden rounded-2xl border border-[#D9DFE5] bg-white">
          {rows.map((r) => (
            <li key={r.ref} className="border-t border-[#E7EBEF] first:border-t-0">
              <a href={r.href} className="flex items-center gap-3 px-4 py-3 text-[#142231] no-underline hover:bg-[#F3F5F7]">
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-semibold">{displayName(r.name)}</div>
                  <div className="text-[13px] text-[#4A5866]">{r.sub}</div>
                </div>
                <ChevronRight size={18} className="flex-none text-[#8C99A6]" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
