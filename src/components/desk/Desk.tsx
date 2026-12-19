"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ExternalLink, RotateCcw, Search, Volume2 } from "lucide-react";
import type { ClientSummary, ClientsSearchResponse, OverviewData } from "@/lib/types";
import { speakFr } from "@/components/pass/api";
import { displayName } from "@/components/pass/ui";
import Dispatch from "./Dispatch";
import Counters from "./Counters";
import { useOrigin, useSharedState, useWeather } from "./useShared";

const FILTERS: { key: string; label: string }[] = [
  { key: "all", label: "Tous" },
  { key: "stuck_part", label: "Pièce bloquée mais en stock" },
  { key: "lemon_r404a", label: "Machines à risque (R404A, pannes)" },
  { key: "expired_contract", label: "Contrat échu" },
  { key: "lyon_fgas", label: "Lyon : plaque gaz manquante" },
  { key: "debtors", label: "Factures en retard" },
  { key: "live_week", label: "Visite cette semaine" },
];

export default function Desk({ overview }: { overview: OverviewData }) {
  const heroes = overview.heroes;
  const [selected, setSelected] = useState<string>(heroes[0]?.clientRef ?? "CLI-14483");
  const [frameNonce, setFrameNonce] = useState(0);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [results, setResults] = useState<ClientsSearchResponse | null>(null);
  const { state, reset, refresh } = useSharedState(2000);
  const weather = useWeather();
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

  const brief = state?.latestTechBrief ?? null;
  const selectedHero = heroes.find((h) => h.clientRef === selected);
  const passPath = `/pass/${selected}${selectedHero ? `?tab=${selectedHero.defaultTab}` : ""}`;

  return (
    <div className="min-h-dvh bg-[#F3F5F7] text-[#142231]">
      <header className="flex flex-wrap items-center justify-between gap-3 bg-[#142231] px-6 py-3.5 text-white lg:px-8">
        <div className="flex items-baseline gap-3">
          <span className="font-display text-[22px] font-bold">Froid-Pass</span>
          <span className="text-sm text-[#B9C6D3]">Brévane 2.0 · vue équipe</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          {weather?.cities.map((c) => (
            <span key={c.city} className="rounded-full border border-[#3A4D60] px-3 py-1.5 text-[#D5DEE7]">
              {c.city} {Math.round(c.temperatureC)} °C
              {c.heatwaveRisk !== "Normal" && <strong className="ml-1 text-[#FFB27A]">· {c.heatwaveRisk}</strong>}
            </span>
          ))}
          {weather && <span className="text-[#8FA1B3]">{weather.source === "open-meteo-live" ? "météo en direct" : "météo saisonnière"}</span>}
          <a href="/stage" className="rounded-full bg-white px-3 py-1.5 font-semibold text-[#142231]">Mode scène</a>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1400px] flex-col gap-5 px-4 py-5 lg:px-8">
        <section className="flex flex-col gap-2">
          <h1 className="font-display text-2xl font-bold leading-tight lg:text-[28px]">
            Le client devient le capteur : 10 secondes de relevé, et Brévane voit les pannes arriver.
          </h1>
          <div className="flex flex-wrap gap-2 text-[13px]">
            {["Sauvegarde judiciaire depuis le 14/10/2026", "+1 M€/an à trouver avant le 30/06/2027", "0 embauche, 0 licenciement", "Investissement < 10 k€"].map((t) => (
              <span key={t} className="rounded-full bg-[#E6F0FA] px-3 py-1 font-medium text-[#08467F]">{t}</span>
            ))}
          </div>
        </section>

        <Counters counters={state?.counters} targets={overview.tribunalTargets} />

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
                  placeholder={`Chercher parmi ${(overview.counts.clientsTotal ?? overview.counts.uniqueSiretsTotal).toLocaleString("fr-FR")} clients (nom, ville, CLI-, 411LY…)`}
                  className="w-full bg-transparent text-[15px] outline-none"
                />
              </label>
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
              <h2 className="mb-2 text-[15px] font-bold">Les 4 cas à montrer</h2>
              <div className="flex flex-col gap-2">
                {heroes.map((h) => (
                  <button
                    key={h.clientRef}
                    onClick={() => open(h.clientRef)}
                    className={`rounded-xl border p-3 text-left transition ${h.clientRef === selected ? "border-[#0A58A8] bg-[#E6F0FA]" : "border-[#D9DFE5] hover:border-[#8C99A6]"}`}
                  >
                    <div className="text-xs font-semibold text-[#08467F]">Cas {h.heroNumber} · {h.tag}</div>
                    <div className="text-[15px] font-semibold">{displayName(h.name)}</div>
                    <div className="text-[13px] leading-snug text-[#4A5866]">{h.headline}</div>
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
            <div className="flex items-center gap-4 rounded-2xl border border-[#D9DFE5] bg-white p-4">
              <div className="rounded-lg bg-white p-1.5 ring-1 ring-[#D9DFE5]">
                {origin ? <QRCodeSVG value={origin + passPath} size={124} level="M" /> : <div className="h-[124px] w-[124px]" />}
              </div>
              <div className="flex min-w-0 flex-col gap-1">
                <div className="text-[15px] font-bold">Scannez avec votre téléphone</div>
                <div className="text-[13px] leading-snug text-[#4A5866]">
                  C'est le QR collé sur la machine{selectedHero ? ` de ${displayName(selectedHero.name)}` : ""}. Aucune appli, aucun mot de passe.
                </div>
                <a href={passPath} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[13px] font-semibold">
                  Ouvrir la fiche <ExternalLink size={14} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 rounded-2xl bg-[#142231] p-4 text-white">
              <h2 className="text-[15px] font-bold">Côté technicien</h2>
              {brief ? (
                <>
                  <div className="text-[13px] text-[#B9C6D3]">Pour {brief.technicienNom} · SMS + message vocal</div>
                  <p className="rounded-xl bg-[#1E3245] p-3 text-sm leading-relaxed">{brief.voiceScriptFr}</p>
                  <button onClick={() => speakFr(brief.voiceScriptFr)} className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white font-semibold text-[#142231]">
                    <Volume2 size={18} aria-hidden="true" /> Écouter
                  </button>
                </>
              ) : (
                <p className="text-sm leading-relaxed text-[#D5DEE7]">
                  Dès qu'un client signale un souci ou qu'une pièce est débloquée, le message envoyé au technicien apparaît ici, en français, prêt à écouter.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-[#D9DFE5] bg-white p-4">
              <h2 className="mb-2 text-[15px] font-bold">En direct</h2>
              {state?.recentActions.length ? (
                <ol className="flex flex-col gap-2">
                  {state.recentActions.slice(0, 6).map((a) => (
                    <li key={a.id} className="text-[13px] leading-snug">
                      <span className="text-[#4A5866]">
                        {new Date(a.timestamp).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })} · {displayName(a.clientName)}
                      </span>
                      <br />
                      {a.label}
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
          <h2 className="text-[17px] font-bold">Ce qu'on dit chez Brévane, ce que montrent les données</h2>
          <div className="mt-3 grid gap-4 md:grid-cols-3">
            {overview.mythsVsReality.map((m) => (
              <div key={m.id} className="flex flex-col gap-1">
                <div className="text-xs font-semibold text-[#4A5866]">{m.actor}</div>
                <div className="text-sm italic text-[#3E4C59]">{m.myth}</div>
                <div className="text-[15px] font-semibold leading-snug">{m.reality}</div>
                <div className="text-xs text-[#4A5866]">{m.definition} · source : {m.source}</div>
              </div>
            ))}
          </div>
        </section>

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
    c.missingFgasCount > 0 && `${c.missingFgasCount} plaque(s) gaz`,
    c.overdueTtc > 0 && `${Math.round(c.overdueTtc).toLocaleString("fr-FR")} € en retard`,
  ].filter(Boolean) as string[];
  return (
    <button onClick={onClick} className={`flex flex-col border-t border-[#E7EBEF] px-1 py-2 text-left ${active ? "bg-[#E6F0FA]" : "hover:bg-[#F3F5F7]"}`}>
      <span className="text-sm font-semibold">
        {displayName(c.name)} <span className="font-normal text-[#4A5866]">· {c.clientRef} · {c.city}</span>
      </span>
      {tags.length > 0 && <span className="text-xs text-[#9A3A08]">{tags.join(" · ")}</span>}
    </button>
  );
}
