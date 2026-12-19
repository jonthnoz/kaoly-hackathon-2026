"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ExternalLink, RotateCcw, Search } from "lucide-react";
import type { ClientSummary, ClientsSearchResponse, OverviewData } from "@/lib/types";
import { displayName, plainHeadline, plainTag } from "@/components/pass/ui";
import { CalendarX2, Gauge, Package, Thermometer } from "lucide-react";

const HERO_ICON = { 1: Thermometer, 2: Package, 3: Gauge, 4: CalendarX2 } as const;
import Dispatch from "./Dispatch";
import BriefCard from "@/components/pass/BriefCard";
import Counters from "./Counters";
import TechQr from "./TechQr";
import AppNav from "./AppNav";
import { useOrigin, useSharedState } from "./useShared";

const FILTERS: { key: string; label: string }[] = [
  { key: "all", label: "Tous" },
  { key: "stuck_part", label: "Pièce bloquée mais en stock" },
  { key: "lemon_r404a", label: "Machines à risque" },
  { key: "expired_contract", label: "Contrat échu" },
  { key: "lyon_fgas", label: "Lyon : info gaz manquante" },
  { key: "debtors", label: "Factures en retard" },
  { key: "live_week", label: "Visite cette semaine" },
];

export default function Desk({ overview }: { overview: OverviewData }) {
  const heroes = overview.heroes;
  const [selected, setSelected] = useState<string>(heroes[1]?.clientRef ?? "CLI-14483");
  const [frameNonce, setFrameNonce] = useState(0);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [results, setResults] = useState<ClientsSearchResponse | null>(null);
  const { state, reset, refresh } = useSharedState(2000);
  const origin = useOrigin();

  useEffect(() => {
    if (!q.trim() && filter === "all") {
      setResults(null);
      return;
    }
    const id = setTimeout(() => {
      fetch(`/api/clients?q=${encodeURIComponent(q.trim())}&filter=${filter}&limit=12`)
        .then((r) => r.json())
        .then(setResults)
        .catch(() => setResults(null));
    }, 200);
    return () => clearTimeout(id);
  }, [q, filter]);

  function open(ref: string) {
    setSelected(ref);
    setFrameNonce((n) => n + 1);
  }

  const brief = state?.recentActions.find((a) => a.clientRef === selected && a.techBrief)?.techBrief;
  const selectedHero = heroes.find((h) => h.clientRef === selected);
  const passPath = `/pass/${selected}${selectedHero ? `?tab=${selectedHero.defaultTab}${selectedHero.heroNumber === 1 ? "&machine=EQ-156841" : ""}` : ""}`;

  return (
    <div className="min-h-dvh bg-[#F3F5F7] text-[#142231]">
      <AppNav />

      <main className="mx-auto flex max-w-[1400px] flex-col gap-5 px-4 py-5 lg:px-8">
        <section className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl font-bold">Planning SAV</h1>
            <p className="text-sm text-[#4A5866]">
              Repérez les visites bloquées et préparez le départ du technicien.
            </p>
          </div>
          <a href="/equipe/parc" className="text-sm font-semibold">Suivi du parc →</a>
          <a href="/equipe/techniciens" className="text-sm font-semibold">Voir le suivi des techniciens →</a>
        </section>



        <div className="flex flex-wrap items-start gap-5">
          {/* Colonne gauche : recherche + héros */}
          <section className="flex min-w-0 flex-[1_1_320px] flex-col gap-3">
            <div className="rounded-2xl border border-[#D9DFE5] bg-white p-4">
              <label className="flex min-h-12 items-center gap-2 rounded-xl border border-[#D9DFE5] px-3">
                <Search size={18} className="text-[#4A5866]" aria-hidden="true" />
                <span className="sr-only">Chercher un client</span>
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={`Chercher parmi ${(overview.counts.clientsTotal ?? overview.counts.uniqueSiretsTotal).toLocaleString("fr-FR")} clients (nom ou ville)`}
                  className="w-full bg-transparent text-[15px] outline-none"
                />
              </label>
              <details><summary className="mt-2 cursor-pointer text-sm font-semibold">Filtres · {FILTERS.find(f => f.key === filter)?.label}</summary>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {FILTERS.map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setFilter(f.key)}
                    aria-pressed={filter === f.key}
                    className={`min-h-9 rounded-full px-3 text-[13px] ${filter === f.key ? "bg-[#142231] font-semibold text-white" : "border border-[#D9DFE5] bg-white"}`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              </details>
              {results && (
                <div className="mt-3 flex flex-col">
                  <div className="mb-1 text-xs text-[#4A5866]">{results.totalMatched.toLocaleString("fr-FR")} client(s) trouvé(s)</div>
                  {results.items.map((c) => (
                    <ResultRow key={c.clientRef} c={c} active={c.clientRef === selected} onClick={() => open(c.clientRef)} />
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#D9DFE5] bg-white p-4">
              <h2 className="mb-2 text-[15px] font-bold">Dossiers de démonstration</h2>
              <div className="flex flex-col gap-2">
                {heroes.map((h) => (
                  <button
                    key={h.clientRef}
                    onClick={() => open(h.clientRef)}
                    className={`rounded-xl border p-3 text-left transition ${h.clientRef === selected ? "border-[#1F7A63] bg-[#E2F2EC]" : "border-[#D9DFE5] hover:border-[#8C99A6]"}`}
                  >
                    {(() => { const I = HERO_ICON[h.heroNumber as 1 | 2 | 3 | 4] ?? Thermometer; return (
                    <div className="flex gap-3">
                      <span className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-[#E2F2EC] text-[#1F7A63]"><I size={18} aria-hidden="true" /></span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#165A49]">Cas {h.heroNumber} · {plainTag(h.tag)}</div>
                        <div className="text-[15px] font-semibold">{displayName(h.name)}</div>
                        <div className="text-[13px] leading-snug text-[#4A5866]">{plainHeadline(h)}</div>
                      </div>
                    </div>); })()}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Centre : le téléphone du client, en direct */}
          <section className="flex flex-[0_1_410px] flex-col items-center gap-2">
            <div className="overflow-hidden rounded-[36px] border-[10px] border-[#142231] bg-white shadow-lg">
              <iframe
                key={`${selected}-${frameNonce}`}
                src={passPath}
                title={`Fiche Froid-Pass de ${selected}`}
                className="block h-[760px] w-[375px] max-w-full"
              />
            </div>
            <div className="text-[13px] text-[#4A5866]">Ce que voit le restaurateur sur son téléphone</div>
          </section>

          {/* Droite : QR + brief technicien + activité */}
          <section className="flex min-w-0 flex-[1_1_320px] flex-col gap-3">
            <Dispatch key={selected} clientRef={selected} refresh={refresh} />
            <details><summary className="cursor-pointer py-2 font-semibold">QR codes : téléphone client et technicien</summary>
            <div className="flex items-center gap-4 rounded-2xl border border-[#D9DFE5] bg-white p-4">
              <div className="rounded-lg bg-white p-1.5 ring-1 ring-[#D9DFE5]">
                {origin ? <QRCodeSVG value={origin + passPath} size={124} level="M" /> : <div className="h-[124px] w-[124px]" />}
              </div>
              <div className="flex min-w-0 flex-col gap-1">
                <div className="text-[15px] font-bold">Scannez avec votre téléphone</div>
                <div className="text-[13px] leading-snug text-[#4A5866]">
                  Accès à la fiche client sans installation.
                </div>
                <a href={passPath} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[13px] font-semibold">
                  Ouvrir la fiche <ExternalLink size={14} aria-hidden="true" />
                </a>
              </div>
            </div>

            <TechQr clientRef={selected} origin={origin} /></details>

            <div className="flex flex-col gap-2.5 rounded-2xl bg-[#142231] p-4 text-white">
              <h2 className="text-[15px] font-bold">Côté technicien</h2>
              {brief ? (
                <>
                  <div className="text-[13px] text-[#B9C6D3]">Fiche de départ de {brief.technicienNom}, sur son téléphone</div>
                  <BriefCard brief={brief} dark />
                </>
              ) : (
                <p className="text-sm leading-relaxed text-[#D5DEE7]">
                  Dès qu'un client signale un souci ou qu'une pièce est débloquée, la fiche de départ apparaît ici, en français, prêt à écouter.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-[#D9DFE5] bg-white p-4">
              <h2 className="mb-2 text-[15px] font-bold">En direct</h2>
              {state?.recentActions.length ? (
                <ol className="flex flex-col gap-2">
                  {state.recentActions.slice(0, 6).map((a) => (
                    <li key={a.id} className={`-mx-1.5 px-1.5 py-0.5 text-[13px] leading-snug ${Date.now() - new Date(a.timestamp).getTime() < 15000 ? "fp-new" : ""}`}>
                      <span className="text-[#4A5866]">
                        {new Date(a.timestamp).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })} · {displayName(a.clientName)}
                      </span>
                      <br />
                      <button className="text-left font-medium text-[#165A49]" onClick={() => open(a.clientRef)}>{a.label} →</button>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-[13px] text-[#4A5866]">Aucune action pour l'instant. Faites un relevé dans le téléphone.</p>
              )}
            </div>
          </section>
        </div>

        <section className="rounded-2xl border border-[#D9DFE5] bg-white p-5">
          <details><summary className="cursor-pointer font-bold">Ce que montrent les données</summary>
          <div className="mt-3 grid gap-4 md:grid-cols-3">
            {overview.mythsVsReality.map((m) => (
              <div key={m.id} className="flex flex-col gap-1">
                <div className="text-xs font-semibold text-[#4A5866]">{m.actor}</div>
                <div className="text-sm italic text-[#3E4C59]">{m.myth}</div>
                <div className="text-[15px] font-semibold leading-snug">{m.reality}</div>
                <div className="text-xs text-[#4A5866]">{m.definition} · source : {m.source}</div>
              </div>
            ))}
          </div></details>
        </section>

        <Counters counters={state?.counters} targets={overview.tribunalTargets} />
        <footer className="flex flex-wrap items-center justify-between gap-3 pb-4 text-xs text-[#4A5866]">
          <span>
            Données : export Brévane du {overview.exportDate} · {overview.counts.equipmentsTotal.toLocaleString("fr-FR")} machines ·{" "}
            {overview.counts.liveVisitsTotal} visites prévues du 1er au 5 décembre · stockage {state?.storage === "upstash-redis" ? "partagé (Redis)" : "local"}
          </span>
          <button
            onClick={() => {
              if (confirm("Remettre les compteurs de la démo à zéro ?")) reset();
            }}
            className="flex min-h-9 items-center gap-1.5 rounded-lg border border-[#D9DFE5] bg-white px-3 font-medium text-[#142231]"
          >
            <RotateCcw size={14} aria-hidden="true" /> Remettre la démo à zéro
          </button>
        </footer>
      </main>
    </div>
  );
}

function ResultRow({ c, active, onClick }: { c: ClientSummary; active: boolean; onClick: () => void }) {
  const tags = [
    c.hasStuckPartInStock && "pièce en stock",
    c.hasLemonOrR404a && "machine à risque",
    c.contractStatus === "échu non renouvelé" && "contrat échu",
    c.missingFgasCount > 0 && `${c.missingFgasCount} info(s) gaz à compléter`,
    c.overdueTtc > 0 && `${Math.round(c.overdueTtc).toLocaleString("fr-FR")} € en retard`,
  ].filter(Boolean) as string[];
  return (
    <button onClick={onClick} className={`flex flex-col border-t border-[#E7EBEF] px-1 py-2 text-left ${active ? "bg-[#E2F2EC]" : "hover:bg-[#F3F5F7]"}`}>
      <span className="text-sm font-semibold">
        {displayName(c.name)} <span className="font-normal text-[#4A5866]">· {c.clientRef} · {c.city}</span>
      </span>
      {tags.length > 0 && <span className="text-xs text-[#9A3A08]">{tags.join(" · ")}</span>}
    </button>
  );
}
