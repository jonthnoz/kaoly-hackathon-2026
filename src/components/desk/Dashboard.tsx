"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, CirclePlay, Landmark, RotateCcw, Search, Smartphone, Truck, X } from "lucide-react";
import type { ClientPassDetail, ClientsSearchResponse, FleetItem, MachineItem, OverviewData, TripResponse } from "@/lib/types";
import { dayLabel, displayName, eur0, plainHeadline, slotLabel } from "@/components/pass/ui";
import BriefCard from "@/components/pass/BriefCard";
import Logo from "@/components/Logo";
import DemoTabs from "@/components/nav/DemoTabs";
import { START_EVENT } from "@/components/guide/Guide";
import { useCountUp } from "@/components/pass/useCountUp";
import type { FollowUp } from "@/lib/portfolio";
import { postAction } from "@/components/pass/api";
import Dispatch from "./Dispatch";
import DirectionPanel from "./DirectionPanel";
import { useSharedState } from "./useShared";
import type { MapIncident, MapTech } from "./ControlMap";

const ControlMap = dynamic(() => import("./ControlMap"), { ssr: false });

/* Poste agence : la file de travail au centre, les techniciens à droite, le dossier en volet. */
const D = { bg: "#F0F2F3", line: "#D6DBDE", text: "#1D2B36", muted: "#5B6B78" };
const L = { line: "#D6DBDE", head: "#F7F8F9", text: "#1D2B36", muted: "#5B6B78" };

const FILTERS: { key: string; label: string }[] = [
  { key: "all", label: "Tous" },
  { key: "stuck_part", label: "Pièce en stock" },
  { key: "lemon_r404a", label: "Machines à risque" },
  { key: "expired_contract", label: "Contrat échu" },
  { key: "lyon_fgas", label: "Info gaz Lyon" },
  { key: "debtors", label: "Factures en retard" },
  { key: "live_week", label: "Visite cette semaine" },
];

const PRIO = {
  P1: { label: "Urgente", color: "#C8372D" },
  P2: { label: "Haute", color: "#E07B1A" },
  P3: { label: "Normale", color: "#C9A400" },
  info: { label: "Info", color: "#9AA6B0" },
} as const;
type Prio = keyof typeof PRIO;
const STATE: Record<string, { label: string; dark: string; light: string }> = {
  reservee: { label: "Pièce réservée", dark: "", light: "bg-[#DDF2EA] text-[#12603F]" },
  en_attente_piece: { label: "En attente pièce", dark: "bg-[#4A3412] text-[#F5C97A]", light: "bg-[#FDEBD3] text-[#8A4B08]" },
  planifiee: { label: "Planifiée", dark: "bg-[#173A52] text-[#8CC4F0]", light: "bg-[#E3EEF9] text-[#0B4F8A]" },
  en_cours: { label: "En cours", dark: "bg-[#174235] text-[#7FD8B4]", light: "bg-[#DDF2EA] text-[#12603F]" },
  fait: { label: "Fait", dark: "", light: "bg-[#DDF2EA] text-[#12603F]" },
  nouveau: { label: "Nouveau", dark: "bg-[#33285A] text-[#C2B3FF]", light: "bg-[#E8E3F7] text-[#4B3A8F]" },
  ouvert: { label: "Ouvert", dark: "bg-[#23302F] text-[#B9CBC7]", light: "bg-[#EEF0F2] text-[#3E4C59]" },
};

const needsAttention = (m: MachineItem) => m.isLemon || m.fgasStatus === "MISSING_CHARGE" || m.fgasStatus === "OVERDUE" || m.fgasStatus === "NEVER_CHECKED";
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

type Row = { key: string; ref: string; number: string; prio: Prio; client: string; desc: string; state: string; fresh?: boolean; tech?: string; slot?: string };
type Actions = NonNullable<ReturnType<typeof useSharedState>["state"]>["recentActions"];

export default function Dashboard({ overview, pool }: { overview: OverviewData; pool: typeof import("@/lib/portfolio").pool }) {
  const heroes = overview.heroes;
  const [open, setOpen] = useState<string | null>(null);
  const [direction, setDirection] = useState(false);
  const geoAsked = useRef(new Set<string>());
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [results, setResults] = useState<ClientsSearchResponse | null>(null);
  const [heroDetails, setHeroDetails] = useState<Record<string, ClientPassDetail>>({});
  const [places, setPlaces] = useState<Record<string, { lat: number; lng: number }>>({});
  const [fleet, setFleet] = useState<FleetItem[]>([]);
  const [pending, setPending] = useState<FollowUp[]>([]);
  const [week, setWeek] = useState<ClientsSearchResponse | null>(null);
  const { state, reset, refresh } = useSharedState(2000);
  const actions = useMemo(() => state?.recentActions ?? [], [state]);
  const actionsCount = state?.counters.actionsCount ?? 0;

  // Même file que le suivi du parc, y compris les alertes sorties du journal récent.
  useEffect(() => {
    let active = true;
    async function load() {
      const response = await fetch("/api/portfolio", { cache: "no-store" });
      if (!response.ok || !active) return;
      const rows: FollowUp[] = await response.json();
      if (active) setPending(rows.filter(row => row.at && !row.reviewed));
    }
    const refreshTasks = () => load().catch(() => { /* conserver la file jusqu’au prochain relevé */ });
    refreshTasks();
    const timer = setInterval(refreshTasks, 4000);
    return () => { active = false; clearInterval(timer); };
  }, [actionsCount]);

  // Dossiers suivis : visite réelle (priorité, état, numéro) et position géocodée de l'adresse.
  useEffect(() => {
    let alive = true;
    Promise.all(heroes.map((h) => fetch(`/api/pass/${encodeURIComponent(h.clientRef)}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null))).then(
      (list: (ClientPassDetail | null)[]) => {
        if (!alive) return;
        const map = Object.fromEntries(list.filter(Boolean).map((d) => [d!.clientRef, d!]));
        setHeroDetails(map);
        for (const d of Object.values(map)) {
          const v = d.liveVisits[0];
          if (!v || geoAsked.current.has(d.clientRef)) continue;
          geoAsked.current.add(d.clientRef);
          fetch(`/api/trip?clientRef=${encodeURIComponent(d.clientRef)}&planifId=${encodeURIComponent(v.planifId)}`, { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((t: TripResponse | null) => alive && t?.destination && setPlaces((p) => (p[d.clientRef] ? p : { ...p, [d.clientRef]: { lat: t.destination!.lat, lng: t.destination!.lng } })))
            .catch(() => null);
        }
      },
    );
    return () => {
      alive = false;
    };
  }, [heroes, actionsCount]);

  // Autres clients avec une visite cette semaine (complète la file).
  useEffect(() => {
    fetch("/api/clients?filter=live_week&limit=20")
      .then((r) => r.json())
      .then(setWeek)
      .catch(() => null);
  }, []);

  // Techniciens en mission (positions GPS réelles), toutes les 4 s.
  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/trip?all=1", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((r) => alive && r && setFleet(r.items))
        .catch(() => null);
    load();
    const id = setInterval(load, 4000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (!q.trim() && filter === "all") return setResults(null);
    const id = setTimeout(() => {
      fetch(`/api/clients?q=${encodeURIComponent(q.trim())}&filter=${filter}&limit=25`)
        .then((r) => r.json())
        .then(setResults)
        .catch(() => setResults(null));
    }, 200);
    return () => clearTimeout(id);
  }, [q, filter]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(null);
      setDirection(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const cases: Row[] = heroes.map((h) => {
    const v = heroDetails[h.clientRef]?.liveVisits[0];
    const trip = fleet.find(f => f.trip.planifId === v?.planifId)?.trip;
    const status = trip?.steps.done ? "fait" : trip?.steps.en_route ? "en_cours" : v?.pickupRequested ? "reservee" : v?.statut ?? "ouvert";
    return { key: h.clientRef, ref: h.clientRef, number: v?.planifId ?? h.clientRef, client: displayName(h.name), desc: v?.pickupRequested ? v.pieceLibelle ?? "Pièce réservée" : plainHeadline(h), prio: status === "fait" ? "info" : (v?.priorite as Prio) ?? "P3", state: status, tech: v?.technicienNom, slot: v ? `${dayLabel(v.datePrevue).replace(/^\S+ /, "")}, ${slotLabel(v.creneauPrevu)}` : undefined };
  });
  const live: Row[] = pending.map(task => ({
    key: "task-" + task.key, ref: task.clientRef, number: hhmm(task.at),
    client: displayName(task.name), desc: [task.title, task.machine].filter(Boolean).join(" · "),
    prio: task.urgent ? "P1" : task.priority === 0 ? "P2" : "P3", state: "nouveau",
    fresh: Date.now() - new Date(task.at).getTime() < 15000,
  }));
  const order: Prio[] = ["P1", "P2", "P3", "info"];
  const queue: Row[] = results
    ? results.items.map((c) => ({
        key: c.clientRef, ref: c.clientRef, number: c.clientRef, client: displayName(c.name), state: "ouvert",
        prio: c.hasStuckPartInStock || c.hasLemonOrR404a ? "P2" : "info",
        desc: [c.hasStuckPartInStock && "Pièce en stock", c.hasLemonOrR404a && "Machine à risque", c.contractStatus === "échu non renouvelé" && "Contrat échu", c.overdueTtc > 0 && `${eur0(c.overdueTtc)} en retard`].filter(Boolean).join(" · ") || c.city,
      }))
    : [
        ...[...live, ...cases].sort((a, b) => order.indexOf(a.prio) - order.indexOf(b.prio)),
        ...(week?.items ?? [])
          .filter((c) => !heroes.some((h) => h.clientRef === c.clientRef))
          .map((c) => ({
            key: `w-${c.clientRef}`, ref: c.clientRef, number: c.clientRef, client: displayName(c.name), state: "planifiee",
            prio: (c.hasStuckPartInStock || c.hasLemonOrR404a ? "P2" : "P3") as Prio,
            desc: [c.hasStuckPartInStock && "Pièce en stock", c.hasLemonOrR404a && "Machine à risque", c.contractStatus === "échu non renouvelé" && "Contrat échu", c.overdueTtc > 0 && `${eur0(c.overdueTtc)} en retard`].filter(Boolean).join(" · ") || `Visite prévue cette semaine · ${c.city}`,
          })),
      ];

  const enRoute = fleet.filter((f) => f.trip.steps.en_route && !f.trip.steps.on_site && !f.trip.steps.done);
  const urgentCount = cases.filter((c) => c.prio === "P1").length + live.filter((l) => l.prio === "P1").length;

  const incidents: MapIncident[] = useMemo(
    () => cases.filter((c) => places[c.ref]).map((c) => ({ ref: c.ref, ...places[c.ref], label: `${c.client} · ${PRIO[c.prio].label}`, urgent: c.prio === "P1", selected: open === c.ref })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(cases.map((c) => [c.ref, c.prio])), places, open],
  );
  const techs: MapTech[] = useMemo(
    () =>
      fleet
        .filter((f) => f.trip.position && !f.trip.steps.done)
        .map((f) => ({
          id: f.trip.planifId, lat: f.trip.position!.lat, lng: f.trip.position!.lng, name: f.trip.technicienNom, eta: f.eta?.minutes,
          dest: f.trip.steps.en_route && !f.trip.steps.on_site && f.destination ? f.destination : undefined,
        })),
    [fleet],
  );

  return (
    <div className="flex min-h-dvh flex-col text-[13px] xl:h-dvh xl:overflow-hidden" style={{ background: D.bg, color: D.text }}>
      {/* ===== Barre supérieure ===== */}
      <header className="flex flex-none flex-wrap items-center gap-x-5 gap-y-2 border-b bg-white px-4 py-2" style={{ borderColor: D.line }}>
        <a href="/equipe" className="flex items-center gap-2 text-[#1D2B36] no-underline">
          <Logo size={28} state={enRoute.length ? "live" : "idle"} />
          <span className="font-display text-[18px] font-bold">Froid-Pass</span>
          <span className="hidden rounded bg-[#E2F2EC] px-1.5 py-0.5 text-[11px] font-semibold text-[#165A49] sm:inline">Agence</span>
        </a>
        <label className="flex min-h-9 min-w-[240px] flex-1 items-center gap-2 rounded-md border bg-[#F7F8F9] px-2.5 lg:max-w-[380px]" style={{ borderColor: D.line }}>
          <Search size={15} aria-hidden="true" style={{ color: D.muted }} />
          <span className="sr-only">Chercher un client</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Chercher parmi ${(overview.counts.clientsTotal ?? overview.counts.uniqueSiretsTotal).toLocaleString("fr-FR")} clients`}
            className="w-full bg-transparent text-[13px] outline-none"
          />
        </label>
        <DemoTabs dark={false} />
        <a href="/stage" className="font-semibold text-[#165A49]">Scène QR</a>
        <button
          onClick={() => window.dispatchEvent(new CustomEvent(START_EVENT, { detail: 0 }))}
          className="flex h-9 items-center gap-1.5 rounded-md bg-[#1F7A63] px-3 text-[13px] font-semibold text-white hover:bg-[#165A49]"
        >
          <CirclePlay size={15} aria-hidden="true" /> Visite guidée
        </button>
        <button data-guide="direction" onClick={() => setDirection(true)} className="flex h-9 items-center gap-1.5 rounded-md border bg-white px-3 text-[13px] font-semibold text-[#1D2B36] hover:border-[#1F7A63]" style={{ borderColor: D.line }}>
          <Landmark size={15} aria-hidden="true" /> Direction
        </button>
        <div className="ml-auto flex items-center gap-3" style={{ color: D.muted }}>
          <span className="flex items-center gap-1.5 text-xs"><span className="h-2 w-2 animate-pulse rounded-full bg-[#1F7A63]" /> En direct</span>
          <span className="relative" aria-label={`${actions.length} notification(s)`}>
            <Bell size={17} aria-hidden="true" />
            {actions.length > 0 && <span className="absolute -right-1.5 -top-1.5 rounded-full bg-[#C8372D] px-1 text-[10px] font-bold text-white">{actions.length}</span>}
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1F3A3D] text-[11px] font-bold text-white" aria-hidden="true">AG</span>
        </div>
      </header>

      {/* ===== Bandeau de compteurs ===== */}
      <section data-guide="kpis" aria-label="Compteurs en direct" className="grid flex-none grid-cols-2 gap-2 px-3 pt-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Signalements ouverts" value={cases.filter(c => c.state !== "fait").length + live.length} />
        <Stat label="Urgences" value={urgentCount} tone={urgentCount ? "#C8372D" : undefined} />
        <Stat label={enRoute.some(f => f.trip.simulated) ? "En route · dont 1 simulé" : "Techniciens en route"} value={enRoute.length} tone={enRoute.length ? "#1F7A63" : undefined} />
        <Stat label="Économies ponctuelles (est.)" value={state?.counters.oneTimeSavingsEur ?? 0} euro tone="#12603F" />
        <Stat label="Gain par an (estimé)" value={state?.counters.recurringResultEurYr ?? 0} euro prefix="+" target={overview.tribunalTargets.recurringResultTargetEurYr} tone="#12603F" />
        <Stat label="Argent récupéré (simulé)" value={state?.counters.cashUnlockedEur ?? 0} euro />
      </section>

      <div className="grid min-h-0 flex-1 gap-3 p-3 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* ===== File des signalements (le cœur) ===== */}
        <section data-guide="queue" className="flex min-h-0 flex-col overflow-hidden rounded-lg border bg-white shadow-[0_1px_2px_rgba(16,24,32,0.05)]" style={{ borderColor: D.line }}>
          <header className="flex flex-none flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5" style={{ borderColor: D.line }}>
            <div>
              <h1 className="text-[15px] font-bold">{results ? `${results.totalMatched.toLocaleString("fr-FR")} client(s) trouvé(s)` : "File des signalements"}</h1>
              <p className="text-xs" style={{ color: D.muted }}>{results ? "Effacez la recherche pour revenir à la file." : "Triée par urgence · cliquez une ligne pour ouvrir le dossier"}</p>
            </div>
            <a href="/equipe/parc" className="ml-auto font-semibold text-[#165A49]">Suivi du parc →</a>
            <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filtrer" className="h-8 rounded-md border bg-white px-2 text-xs" style={{ borderColor: D.line }}>
              {FILTERS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
            </select>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <table className="w-full border-collapse">
              <thead className="sticky top-0 z-10 bg-[#F7F8F9]">
                <tr className="text-left text-[11px] uppercase tracking-wide" style={{ color: D.muted }}>
                  {["Priorité", "Numéro", "Client", "Problème", "État", "Technicien", "Créneau"].map((h) => (
                    <th key={h} className="border-b px-3 py-2 font-semibold" style={{ borderColor: D.line }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {queue.map((r, i) => (
                  <tr
                    key={r.key}
                    data-guide={i === 0 ? "queue-row" : undefined}
                    data-ref={r.ref}
                    onClick={() => setOpen(r.ref)}
                    className={`cursor-pointer align-top transition ${r.fresh ? "fp-new" : ""} ${open === r.ref ? "bg-[#E2F2EC]" : i % 2 ? "bg-[#FAFBFB] hover:bg-[#EEF5F2]" : "bg-white hover:bg-[#EEF5F2]"}`}
                  >
                    <td className="border-b px-3 py-2.5" style={{ borderColor: "#E9ECEE" }}>
                      <span className="flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold"><Dot c={PRIO[r.prio].color} />{PRIO[r.prio].label}</span>
                    </td>
                    <td className="whitespace-nowrap border-b px-3 py-2.5 text-xs font-semibold text-[#1F7A63]" style={{ borderColor: "#E9ECEE" }}>{r.number}</td>
                    <td className="border-b px-3 py-2.5 font-semibold" style={{ borderColor: "#E9ECEE" }}>{r.client}</td>
                    <td className="border-b px-3 py-2.5 leading-snug" style={{ borderColor: "#E9ECEE", color: D.muted }}>{r.desc}</td>
                    <td className="border-b px-3 py-2.5" style={{ borderColor: "#E9ECEE" }}>
                      <span className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-semibold ${STATE[r.state]?.light ?? STATE.ouvert.light}`}>{STATE[r.state]?.label ?? r.state}</span>
                    </td>
                    <td className="whitespace-nowrap border-b px-3 py-2.5" style={{ borderColor: "#E9ECEE" }}>{r.tech ?? "—"}</td>
                    <td className="whitespace-nowrap border-b px-3 py-2.5" style={{ borderColor: "#E9ECEE", color: D.muted }}>{r.slot ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ===== Techniciens ===== */}
        <section data-guide="techs" className="flex min-h-0 flex-col overflow-hidden rounded-lg border bg-white shadow-[0_1px_2px_rgba(16,24,32,0.05)]" style={{ borderColor: D.line }}>
          <header className="flex flex-none items-center justify-between border-b px-4 py-2.5" style={{ borderColor: D.line }}>
            <h2 className="text-[15px] font-bold">Techniciens</h2>
            <span className="text-xs" style={{ color: D.muted }}>{enRoute.length} en route</span>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {enRoute.length > 0 ? (
              <div className="flex flex-col gap-2 p-3">
                {enRoute.map((f) => (
                  <button key={f.trip.planifId} onClick={() => setOpen(f.trip.clientRef)} className="fp-fade flex items-center gap-3 rounded-lg border bg-[#F3FAF7] p-3 text-left hover:border-[#1F7A63]" style={{ borderColor: "#CFE7DD" }}>
                    <Logo state="live" size={30} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{f.trip.technicienNom}</span>
                      <span className="block truncate text-xs" style={{ color: D.muted }}>{f.trip.simulated ? "Trajet simulé" : "En route"} → {displayName(f.clientName)}</span>
                    </span>
                    {f.eta && <span className="font-display text-xl font-bold text-[#1F7A63]">{f.eta.minutes} min</span>}
                  </button>
                ))}
                <div className="h-48 overflow-hidden rounded-lg border" style={{ borderColor: D.line }}>
                  <ControlMap incidents={incidents.filter((i) => enRoute.some((f) => f.trip.clientRef === i.ref))} techs={techs} onSelect={setOpen} />
                </div>
              </div>
            ) : (
              <p className="px-4 py-3 text-xs" style={{ color: D.muted }}>Personne en route pour l'instant. Dès qu'un technicien part, il apparaît ici avec son heure d'arrivée et sa position.</p>
            )}
            <div className="border-t px-4 pb-3 pt-2.5" style={{ borderColor: D.line }}>
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide" style={{ color: D.muted }}>Interventions prévues</div>
              {heroes.map((h) => {
                const v = heroDetails[h.clientRef]?.liveVisits[0];
                if (!v) return null;
                return (
                  <button key={h.clientRef} onClick={() => setOpen(h.clientRef)} className="flex w-full items-center gap-2.5 rounded-md px-1.5 py-1.5 text-left hover:bg-[#F4F6F7]">
                    <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#1F3A3D] text-[11px] font-bold text-white" aria-hidden="true">{v.technicienNom.split(" ").map((w) => w[0]).join("").slice(0, 2)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{v.technicienNom}</span>
                      <span className="block truncate text-xs" style={{ color: D.muted }}>{displayName(h.name)} · {slotLabel(v.creneauPrevu)}</span>
                    </span>
                    <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: PRIO[(v.priorite as Prio)]?.color ?? PRIO.info.color }} />
                  </button>
                );
              })}
            </div>
          </div>
          <button
            onClick={() => {
              if (confirm("Remettre la démo à zéro ?")) reset();
            }}
            className="flex h-9 flex-none items-center justify-center gap-1.5 border-t text-xs font-semibold hover:bg-[#F4F6F7]"
            style={{ borderColor: D.line, color: D.muted }}
          >
            <RotateCcw size={13} aria-hidden="true" /> Remettre la démo à zéro
          </button>
        </section>
      </div>

      {direction && <DirectionPanel overview={overview} pool={pool} counters={state?.counters} onClose={() => setDirection(false)} />}
      {open && <Drawer key={open} tasks={pending.filter(t => t.clientRef === open)} onReview={key => setPending(rows => rows.filter(t => t.key !== key))} clientRef={open} onClose={() => setOpen(null)} actionsCount={actionsCount} actions={actions} refresh={refresh} />}
    </div>
  );
}

/* ===== Volet dossier (clair, pour agir) ===== */
function Drawer({ tasks, onReview, clientRef, onClose, actionsCount, actions, refresh }: { tasks: FollowUp[]; onReview: (key: string) => void; clientRef: string; onClose: () => void; actionsCount: number; actions: Actions; refresh: () => void }) {
  const [detail, setDetail] = useState<ClientPassDetail | null>(null);
  const [tab, setTab] = useState<"activite" | "machines" | "fiche">("activite");

  useEffect(() => {
    let alive = true;
    fetch(`/api/pass/${encodeURIComponent(clientRef)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => alive && setDetail(d))
      .catch(() => null);
    return () => {
      alive = false;
    };
  }, [clientRef, actionsCount]);

  const brief = actions.find((a) => a.clientRef === clientRef && a.techBrief)?.techBrief;
  const clientActions = actions.filter((a) => a.clientRef === clientRef);
  const visit = detail?.liveVisits[0];
  const attention = detail?.machines.filter(needsAttention) ?? [];
  const contract = detail?.contracts[0];
  const prio = PRIO[(visit?.priorite as Prio) ?? "info"];
  const st = STATE[visit?.pickupRequested ? "reservee" : visit?.statut ?? "ouvert"];

  return (
    <div className="fixed inset-0 z-[1000] flex justify-end">
      <button aria-label="Fermer le dossier" onClick={onClose} className="fp-fade absolute inset-0 bg-[rgba(5,12,13,.55)]" />
      <aside data-guide="drawer" role="dialog" aria-modal="true" aria-label="Dossier client" className="fp-drawer relative flex h-full w-full max-w-[620px] flex-col bg-white shadow-2xl" style={{ color: L.text }}>
        {!detail ? (
          <p className="p-6" style={{ color: L.muted }}>Chargement du dossier…</p>
        ) : (
          <>
            <header className="flex-none border-b px-5 pb-3 pt-4" style={{ borderColor: L.line }}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold" style={{ color: L.muted }}>{visit ? `Intervention ${visit.planifId}` : `Client ${detail.clientRef}`}</div>
                  <h2 className="font-display text-2xl font-bold leading-tight">{displayName(detail.name)}</h2>
                  <div className="text-[13px]" style={{ color: L.muted }}>{detail.address}, {detail.city} · agence {detail.agence}</div>
                </div>
                <button onClick={onClose} aria-label="Fermer" autoFocus className="flex h-9 w-9 flex-none items-center justify-center rounded-md hover:bg-[#F0F2F3]"><X size={20} /></button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {visit && <span className="flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-semibold" style={{ borderColor: L.line }}><span className="h-2.5 w-2.5 rounded-full" style={{ background: prio.color }} />{prio.label}</span>}
                {visit && <span className={`rounded px-2 py-0.5 text-xs font-semibold ${st.light}`}>{st.label}</span>}
                <span className="flex-1" />
                <a href={`/pass/${encodeURIComponent(detail.clientRef)}${visit ? "?tab=visite" : ""}`} className="flex h-8 items-center gap-1.5 rounded border bg-white px-2.5 text-xs font-semibold text-[#1D2B36] no-underline hover:bg-[#F4F6F7]" style={{ borderColor: L.line }}>
                  <Smartphone size={14} aria-hidden="true" /> Vue client
                </a>
                {visit && (
                  <a href={`/tech/${encodeURIComponent(detail.clientRef)}/${encodeURIComponent(visit.planifId)}`} className="flex h-8 items-center gap-1.5 rounded border bg-white px-2.5 text-xs font-semibold text-[#1D2B36] no-underline hover:bg-[#F4F6F7]" style={{ borderColor: L.line }}>
                    <Truck size={14} aria-hidden="true" /> Vue technicien
                  </a>
                )}
              </div>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto">
              <div data-guide="action" className="border-b px-5 py-4" style={{ borderColor: L.line }}>
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wide" style={{ color: L.muted }}>Action recommandée</div>
                {tasks.map(task => (
                  <div key={task.key} className="mb-3 rounded-lg bg-[#F3F7F6] p-3">
                    <strong>{task.title} · {task.key}</strong>
                    {task.callback && task.priority === 0 && <p>Rappel demandé par le client</p>}
                    {task.offer && task.callback && <p>Gain estimé de {eur0(task.offer.gain)}/an · {eur0(task.offer.rent)} HT/mois</p>}
                    {task.callback && task.overdue > 0 && <p>Factures échues à vérifier avant financement</p>}
                    <button className="mt-2 font-semibold text-[#165A49]" onClick={async () => {
                      try {
                        await postAction({ type: "review_machine", clientRef, equipementId: task.equipment });
                        onReview(task.key);
                      } catch { alert("Traitement non enregistré. Réessayez."); }
                    }}>Marquer traité</button>
                  </div>
                ))}
                <Dispatch key={clientRef} clientRef={clientRef} refresh={refresh} />
              </div>

              <dl className="grid gap-x-4 gap-y-2 px-5 py-4 text-[13px] sm:grid-cols-2">
                <Field label="Machine">{visit?.equipementLabel ?? "—"}</Field>
                <Field label="Affecté à">{visit?.technicienNom ?? "—"}</Field>
                <Field label="Créneau">{visit ? <span className="first-letter:uppercase">{dayLabel(visit.datePrevue)}, {slotLabel(visit.creneauPrevu)}</span> : "—"}</Field>
                <Field label="Pièce">{visit?.pieceLibelle ?? visit?.pieceAttendue ?? "—"}</Field>
                <Field label="Contrat">{contract ? <>{contract.formule} · <span className={contract.statut === "actif" ? "text-[#12603F]" : "font-semibold text-[#8A4B08]"}>{contract.statut}</span></> : <span className="font-semibold text-[#8A4B08]">aucun</span>}</Field>
                <Field label="Parc">{detail.machines.length} machines{attention.length ? <span className="font-semibold text-[#8A4B08]"> · {attention.length} à surveiller</span> : ""}</Field>
                <Field label="En retard"><span className={detail.overdueTotalTtc > 0 ? "font-semibold text-[#8A4B08]" : ""}>{eur0(detail.overdueTotalTtc)}</span></Field>
                <Field label="Réf. client">{detail.clientRef}</Field>
              </dl>

              <div className="flex border-y px-3" style={{ borderColor: L.line, background: L.head }}>
                {([["activite", `Activité (${clientActions.length + detail.recentVisits.length})`], ["machines", `Machines (${detail.machines.length})`], ["fiche", "Fiche technicien"]] as const).map(([k, l]) => (
                  <button key={k} onClick={() => setTab(k)} className={`-mb-px border-b-2 px-3 py-2 text-xs font-semibold ${tab === k ? "border-[#1F7A63] text-[#1D2B36]" : "border-transparent text-[#5B6B78] hover:text-[#1D2B36]"}`}>{l}</button>
                ))}
              </div>
              <div className="px-5 py-4 text-[13px]">
                {tab === "activite" && (
                  <ol className="flex flex-col">
                    {clientActions.map((a) => <Journal key={a.id} who="Froid-Pass" when={`Aujourd'hui ${hhmm(a.timestamp)}`} accent>{a.label}</Journal>)}
                    {detail.recentVisits.slice(0, 6).map((r) => (
                      <Journal key={r.id} who={r.priorite === "P1" ? "Urgence" : "Intervention"} when={new Date(r.date).toLocaleDateString("fr-FR")} urgent={r.priorite === "P1"}>
                        {r.symptome || r.type}{r.compteRendu ? <span style={{ color: L.muted }}> — {r.compteRendu.slice(0, 140)}{r.compteRendu.length > 140 ? "…" : ""}</span> : null}
                      </Journal>
                    ))}
                    {!clientActions.length && !detail.recentVisits.length && <p style={{ color: L.muted }}>Aucune activité.</p>}
                  </ol>
                )}
                {tab === "machines" && (
                  <table className="w-full border-collapse">
                    <tbody>
                      {[...detail.machines].sort((a, b) => Number(needsAttention(b)) - Number(needsAttention(a))).map((m) => (
                        <tr key={m.equipementId} className="border-t first:border-t-0" style={{ borderColor: "#E9ECEE" }}>
                          <td className="py-2 font-medium">{m.type}</td>
                          <td className="py-2" style={{ color: L.muted }}>{m.marque}{m.dateMiseEnService ? ` · ${m.dateMiseEnService.slice(0, 4)}` : ""}</td>
                          <td className="py-2 text-right">
                            {needsAttention(m)
                              ? <span className="rounded bg-[#FDEBD3] px-1.5 py-0.5 text-[11px] font-semibold text-[#8A4B08]">{m.isLemon ? `${m.breakdowns24m} pannes en 2 ans` : m.fgasStatus === "MISSING_CHARGE" ? "Info gaz à compléter" : "Contrôle de fuite"}</span>
                              : <span className="rounded bg-[#DDF2EA] px-1.5 py-0.5 text-[11px] font-semibold text-[#12603F]">OK</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {tab === "fiche" && (brief ? (
                  <div className="flex flex-col gap-2 rounded-lg bg-[#1F3A3D] p-3 text-white">
                    <div className="text-xs font-semibold text-[#A9C7C0]">Envoyée à {brief.technicienNom}</div>
                    <BriefCard brief={brief} dark />
                  </div>
                ) : (
                  <p style={{ color: L.muted }}>La fiche de départ apparaît ici dès qu'une action est validée.</p>
                ))}
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

function Stat({ label, value, euro = false, prefix = "", target, tone }: { label: string; value: number; euro?: boolean; prefix?: string; target?: number; tone?: string }) {
  const { value: v, bumped } = useCountUp(value);
  return (
    <div className="rounded-lg border bg-white px-3.5 py-2.5 shadow-[0_1px_2px_rgba(16,24,32,0.05)]" style={{ borderColor: D.line }}>
      <div className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: D.muted }}>{label}</div>
      <div key={bumped} className={`font-display text-[28px] font-bold leading-tight tabular-nums ${bumped ? "fp-bump" : ""}`} style={{ color: tone ?? D.text }}>
        {prefix}{v.toLocaleString("fr-FR", { maximumFractionDigits: Number.isInteger(value) ? 0 : 2 })}{euro ? " €" : ""}
      </div>
      {target ? (
        <div className="mt-1 h-1.5 rounded-full bg-[#E9ECEE]">
          <div className="h-1.5 rounded-full transition-all duration-1000" style={{ width: `${Math.min(100, Math.max(value ? 1.5 : 0, (value / target) * 100))}%`, background: "#1F7A63" }} />
        </div>
      ) : null}
    </div>
  );
}

function Dot({ c }: { c: string }) {
  return <span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[92px_1fr] items-baseline gap-2">
      <dt className="text-xs" style={{ color: L.muted }}>{label}</dt>
      <dd className="min-w-0 font-medium">{children}</dd>
    </div>
  );
}

function Journal({ who, when, accent = false, urgent = false, children }: { who: string; when: string; accent?: boolean; urgent?: boolean; children: React.ReactNode }) {
  return (
    <li className="flex gap-3 pb-3 last:pb-0">
      <span className="mt-1 h-2.5 w-2.5 flex-none rounded-full" style={{ background: urgent ? "#C8372D" : accent ? "#1F7A63" : "#AEB8C1" }} />
      <div className="min-w-0">
        <div className="text-[11px]" style={{ color: L.muted }}><strong className="font-semibold" style={{ color: urgent ? "#C8372D" : L.text }}>{who}</strong> · {when}</div>
        <div className="leading-snug">{children}</div>
      </div>
    </li>
  );
}
