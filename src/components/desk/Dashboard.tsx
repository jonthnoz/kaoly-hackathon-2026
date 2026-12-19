"use client";

import { useEffect, useMemo, useState } from "react";
import { Bell, RotateCcw, Search, Smartphone, Truck } from "lucide-react";
import type { ClientPassDetail, ClientsSearchResponse, MachineItem, OverviewData } from "@/lib/types";
import { dayLabel, displayName, eur0, plainHeadline, slotLabel } from "@/components/pass/ui";
import BriefCard from "@/components/pass/BriefCard";
import Logo from "@/components/Logo";
import DemoTabs from "@/components/nav/DemoTabs";
import { useCountUp } from "@/components/pass/useCountUp";
import Dispatch from "./Dispatch";
import Fleet from "./Fleet";
import { useSharedState } from "./useShared";

/* Palette « poste de travail » (inspirée des consoles de service) */
const C = { bar: "#1F3A3D", barText: "#D8E3E2", accent: "#62B39B", page: "#F0F2F3", line: "#D6DBDE", head: "#F7F8F9", text: "#1D2B36", muted: "#5B6B78" };

const FILTERS: { key: string; label: string }[] = [
  { key: "all", label: "Tous les clients" },
  { key: "stuck_part", label: "Pièce bloquée mais en stock" },
  { key: "lemon_r404a", label: "Machines à risque" },
  { key: "expired_contract", label: "Contrat échu" },
  { key: "lyon_fgas", label: "Lyon : info gaz manquante" },
  { key: "debtors", label: "Factures en retard" },
  { key: "live_week", label: "Visite cette semaine" },
];

const PRIO: Record<string, { label: string; color: string }> = {
  P1: { label: "1 - Urgente", color: "#C8372D" },
  P2: { label: "2 - Haute", color: "#E07B1A" },
  P3: { label: "3 - Normale", color: "#C9A400" },
  info: { label: "4 - Info", color: "#8A98A5" },
};
const STATE: Record<string, { label: string; cls: string }> = {
  en_attente_piece: { label: "En attente pièce", cls: "bg-[#FDEBD3] text-[#8A4B08]" },
  planifiee: { label: "Planifiée", cls: "bg-[#E3EEF9] text-[#0B4F8A]" },
  en_cours: { label: "En cours", cls: "bg-[#DDF2EA] text-[#12603F]" },
  nouveau: { label: "Nouveau", cls: "bg-[#E8E3F7] text-[#4B3A8F]" },
  ouvert: { label: "Ouvert", cls: "bg-[#EEF0F2] text-[#3E4C59]" },
};

const needsAttention = (m: MachineItem) =>
  m.isLemon || m.fgasStatus === "MISSING_CHARGE" || m.fgasStatus === "OVERDUE" || m.fgasStatus === "NEVER_CHECKED";
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

type ListRow = { key: string; ref: string; number: string; prio: keyof typeof PRIO; client: string; desc: string; state: keyof typeof STATE; fresh?: boolean };

/** Poste de travail de l'agence : liste des signalements · dossier · techniciens et indicateurs. */
export default function Dashboard({ overview }: { overview: OverviewData }) {
  const heroes = overview.heroes;
  const [selected, setSelected] = useState<string>(heroes[1]?.clientRef ?? heroes[0]?.clientRef ?? "CLI-15663");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [results, setResults] = useState<ClientsSearchResponse | null>(null);
  const [detail, setDetail] = useState<ClientPassDetail | null>(null);
  const [heroDetails, setHeroDetails] = useState<Record<string, ClientPassDetail>>({});
  const [tab, setTab] = useState<"activite" | "machines" | "fiche">("activite");
  const { state, reset, refresh } = useSharedState(2000);
  const actions = state?.recentActions ?? [];
  const actionsCount = state?.counters.actionsCount ?? 0;

  // Les 4 dossiers de démo : priorité, état et numéro viennent de leur visite réelle.
  useEffect(() => {
    let alive = true;
    Promise.all(heroes.map((h) => fetch(`/api/pass/${encodeURIComponent(h.clientRef)}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null)))
      .then((list) => alive && setHeroDetails(Object.fromEntries(list.filter(Boolean).map((d: ClientPassDetail) => [d.clientRef, d]))));
    return () => {
      alive = false;
    };
  }, [heroes, actionsCount]);

  useEffect(() => {
    if (!q.trim() && filter === "all") return setResults(null);
    const id = setTimeout(() => {
      fetch(`/api/clients?q=${encodeURIComponent(q.trim())}&filter=${filter}&limit=20`)
        .then((r) => r.json())
        .then(setResults)
        .catch(() => setResults(null));
    }, 200);
    return () => clearTimeout(id);
  }, [q, filter]);

  useEffect(() => {
    let alive = true;
    fetch(`/api/pass/${encodeURIComponent(selected)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => alive && setDetail(d))
      .catch(() => null);
    return () => {
      alive = false;
    };
  }, [selected, actionsCount]);

  const rows: ListRow[] = useMemo(() => {
    if (results)
      return results.items.map((c) => ({
        key: c.clientRef, ref: c.clientRef, number: c.clientRef, client: displayName(c.name),
        prio: c.hasStuckPartInStock || c.hasLemonOrR404a ? "P2" : "info",
        desc: [c.hasStuckPartInStock && "Pièce en stock", c.hasLemonOrR404a && "Machine à risque", c.contractStatus === "échu non renouvelé" && "Contrat échu", c.overdueTtc > 0 && `${eur0(c.overdueTtc)} en retard`].filter(Boolean).join(" · ") || c.city,
        state: "ouvert",
      }));
    const live: ListRow[] = actions.slice(0, 6).map((a) => ({
      key: a.id, ref: a.clientRef, number: hhmm(a.timestamp), client: displayName(a.clientName), desc: a.label,
      prio: /urgence/i.test(a.label) ? "P1" : "info", state: "nouveau", fresh: Date.now() - new Date(a.timestamp).getTime() < 15000,
    }));
    const cases: ListRow[] = heroes.map((h) => {
      const v = heroDetails[h.clientRef]?.liveVisits[0];
      return {
        key: h.clientRef, ref: h.clientRef, number: v?.planifId ?? h.clientRef, client: displayName(h.name), desc: plainHeadline(h),
        prio: (v?.priorite as keyof typeof PRIO) ?? "P3", state: (v?.statut as keyof typeof STATE) ?? "ouvert",
      };
    });
    return [...live, ...cases];
  }, [results, actions, heroes, heroDetails]);

  const brief = actions.find((a) => a.clientRef === selected && a.techBrief)?.techBrief;
  const clientActions = actions.filter((a) => a.clientRef === selected);
  const visit = detail?.liveVisits[0];
  const attention = detail?.machines.filter(needsAttention) ?? [];
  const contract = detail?.contracts[0];
  const prio = PRIO[visit?.priorite ?? "info"];
  const st = STATE[visit?.statut ?? "ouvert"];

  return (
    <div className="flex min-h-dvh flex-col text-[13px] xl:h-dvh xl:overflow-hidden" style={{ background: C.page, color: C.text }}>
      {/* ===== Barre supérieure ===== */}
      <header className="flex flex-none flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2" style={{ background: C.bar, color: C.barText }}>
        <a href="/equipe" className="flex items-center gap-2 text-white no-underline">
          <Logo size={26} />
          <span className="font-display text-[17px] font-bold">Froid-Pass</span>
          <span className="hidden text-xs sm:inline" style={{ color: C.accent }}>Poste agence</span>
        </a>
        <label className="flex min-h-8 min-w-[260px] flex-1 items-center gap-2 rounded-md bg-white/10 px-2.5 lg:max-w-[420px]">
          <Search size={15} aria-hidden="true" />
          <span className="sr-only">Chercher un client</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Chercher parmi ${(overview.counts.clientsTotal ?? overview.counts.uniqueSiretsTotal).toLocaleString("fr-FR")} clients`}
            className="w-full bg-transparent text-[13px] text-white placeholder:text-[#9FB3B1] outline-none"
          />
        </label>
        <DemoTabs />
        <div className="ml-auto flex items-center gap-3">
          <span className="relative" aria-label={`${actions.length} notification(s)`}>
            <Bell size={17} aria-hidden="true" />
            {actions.length > 0 && <span className="absolute -right-1.5 -top-1.5 rounded-full bg-[#C8372D] px-1 text-[10px] font-bold text-white">{actions.length}</span>}
          </span>
          <span className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold text-[#1F3A3D]" style={{ background: C.accent }} aria-hidden="true">AG</span>
          <span className="hidden text-xs md:inline">Agence Gennevilliers</span>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 gap-2 p-2 xl:grid-cols-[460px_minmax(0,1fr)_360px]">
        {/* ===== Colonne 1 : liste ===== */}
        <Panel
          title={results ? "Clients" : "Signalements ouverts"}
          right={
            <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filtrer" className="h-7 rounded border bg-white px-1.5 text-xs" style={{ borderColor: C.line }}>
              {FILTERS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
            </select>
          }
        >
          <table className="w-full border-collapse">
            <thead className="sticky top-0 z-10" style={{ background: C.head }}>
              <tr className="text-left text-[11px] uppercase tracking-wide" style={{ color: C.muted }}>
                <th className="border-b px-2.5 py-1.5 font-semibold" style={{ borderColor: C.line }}>Priorité</th>
                <th className="border-b px-2 py-1.5 font-semibold" style={{ borderColor: C.line }}>Client · description</th>
                <th className="border-b px-2.5 py-1.5 font-semibold" style={{ borderColor: C.line }}>État</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const active = r.ref === selected && (!r.state || r.state !== "nouveau" || rows.findIndex((x) => x.ref === r.ref) === i);
                return (
                  <tr
                    key={r.key}
                    onClick={() => setSelected(r.ref)}
                    className={`cursor-pointer align-top ${r.fresh ? "fp-new" : ""} ${active ? "bg-[#E4F1EC]" : i % 2 ? "bg-[#FAFBFB] hover:bg-[#F0F4F5]" : "bg-white hover:bg-[#F0F4F5]"}`}
                    style={active ? { boxShadow: `inset 3px 0 0 ${C.accent}` } : undefined}
                  >
                    <td className="border-b px-2.5 py-2" style={{ borderColor: "#E9ECEE" }}>
                      <span className="flex items-center gap-1.5 whitespace-nowrap text-xs"><span className="h-2.5 w-2.5 rounded-full" style={{ background: PRIO[r.prio].color }} />{PRIO[r.prio].label.split(" - ")[1]}</span>
                    </td>
                    <td className="border-b px-2 py-2" style={{ borderColor: "#E9ECEE" }}>
                      <div className="text-[11px] font-semibold text-[#0B5CAD]">{r.number}</div>
                      <div className="font-semibold leading-tight">{r.client}</div>
                      <div className="text-xs leading-snug" style={{ color: C.muted }}>{r.desc}</div>
                    </td>
                    <td className="border-b px-2.5 py-2" style={{ borderColor: "#E9ECEE" }}>
                      <span className={`whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-semibold ${STATE[r.state].cls}`}>{STATE[r.state].label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {results && <div className="px-3 py-2 text-xs" style={{ color: C.muted }}>{results.totalMatched.toLocaleString("fr-FR")} client(s) · effacez la recherche pour revenir aux signalements</div>}
        </Panel>

        {/* ===== Colonne 2 : dossier ===== */}
        <Panel title="Dossier">
          {!detail ? (
            <p className="p-4" style={{ color: C.muted }}>Chargement du dossier…</p>
          ) : (
            <div className="flex flex-col">
              {/* En-tête de fiche */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-3" style={{ borderColor: C.line }}>
                <div className="w-full min-w-0">
                  <div className="text-xs font-semibold" style={{ color: C.muted }}>{visit ? `Intervention ${visit.planifId}` : `Client ${detail.clientRef}`}</div>
                  <h1 className="font-display text-xl font-bold leading-tight">{displayName(detail.name)}</h1>
                </div>
                {visit && <span className="flex items-center gap-1.5 text-xs font-semibold"><span className="h-2.5 w-2.5 rounded-full" style={{ background: prio.color }} />{prio.label}</span>}
                {visit && <span className={`rounded px-2 py-0.5 text-xs font-semibold ${st.cls}`}>{st.label}</span>}
                <span className="flex-1" />
                <a href={`/pass/${encodeURIComponent(detail.clientRef)}${visit ? "?tab=visite" : ""}`} className="flex h-8 items-center gap-1.5 rounded border bg-white px-2.5 text-xs font-semibold text-[#1D2B36] no-underline hover:bg-[#F4F6F7]" style={{ borderColor: C.line }}>
                  <Smartphone size={14} aria-hidden="true" /> Vue client
                </a>
                {visit && (
                  <a href={`/tech/${encodeURIComponent(detail.clientRef)}/${encodeURIComponent(visit.planifId)}`} className="flex h-8 items-center gap-1.5 rounded border bg-white px-2.5 text-xs font-semibold text-[#1D2B36] no-underline hover:bg-[#F4F6F7]" style={{ borderColor: C.line }}>
                    <Truck size={14} aria-hidden="true" /> Vue technicien
                  </a>
                )}
              </div>

              {/* Champs */}
              <dl className="grid gap-x-4 gap-y-2 px-4 py-3 md:grid-cols-2">
                <Field label="Client">{displayName(detail.name)} <span style={{ color: C.muted }}>· {detail.clientRef}</span></Field>
                <Field label="Adresse">{detail.address}, {detail.city}</Field>
                <Field label="Agence">{detail.agence}</Field>
                <Field label="Contrat d'entretien">
                  {contract ? <>{contract.formule} · <span className={contract.statut === "actif" ? "text-[#12603F]" : "font-semibold text-[#8A4B08]"}>{contract.statut}</span></> : <span className="font-semibold text-[#8A4B08]">aucun</span>}
                </Field>
                <Field label="Machine concernée">{visit?.equipementLabel ?? "—"}</Field>
                <Field label="Affecté à">{visit?.technicienNom ?? "—"}</Field>
                <Field label="Créneau">{visit ? <span className="first-letter:uppercase">{dayLabel(visit.datePrevue)}, {slotLabel(visit.creneauPrevu)}</span> : "—"}</Field>
                <Field label="Pièce">{visit?.pieceLibelle ?? visit?.pieceAttendue ?? "—"}</Field>
                <Field label="Parc">{detail.machines.length} machines{attention.length ? <span className="font-semibold text-[#8A4B08]"> · {attention.length} à surveiller</span> : ""}</Field>
                <Field label="Factures en retard"><span className={detail.overdueTotalTtc > 0 ? "font-semibold text-[#8A4B08]" : ""}>{eur0(detail.overdueTotalTtc)}</span></Field>
              </dl>

              {/* Action recommandée */}
              <div className="border-t px-4 py-3" style={{ borderColor: C.line }}>
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wide" style={{ color: C.muted }}>Action recommandée</div>
                <Dispatch key={selected} clientRef={selected} refresh={refresh} />
              </div>

              {/* Onglets de fiche */}
              <div className="flex border-y px-2" style={{ borderColor: C.line, background: C.head }}>
                {([["activite", `Activité (${clientActions.length + detail.recentVisits.length})`], ["machines", `Machines (${detail.machines.length})`], ["fiche", "Fiche technicien"]] as const).map(([k, l]) => (
                  <button key={k} onClick={() => setTab(k)} className={`-mb-px border-b-2 px-3 py-2 text-xs font-semibold ${tab === k ? "border-[#1F3A3D] text-[#1D2B36]" : "border-transparent text-[#5B6B78] hover:text-[#1D2B36]"}`}>{l}</button>
                ))}
              </div>
              <div className="px-4 py-3">
                {tab === "activite" && (
                  <ol className="flex flex-col">
                    {clientActions.map((a) => (
                      <Journal key={a.id} who="Froid-Pass" when={`Aujourd'hui ${hhmm(a.timestamp)}`} accent>{a.label}</Journal>
                    ))}
                    {detail.recentVisits.slice(0, 6).map((r) => (
                      <Journal key={r.id} who={r.priorite === "P1" ? "Urgence" : "Intervention"} when={new Date(r.date).toLocaleDateString("fr-FR")} urgent={r.priorite === "P1"}>
                        {r.symptome || r.type}{r.compteRendu ? <span style={{ color: C.muted }}> — {r.compteRendu.slice(0, 140)}{r.compteRendu.length > 140 ? "…" : ""}</span> : null}
                      </Journal>
                    ))}
                    {!clientActions.length && !detail.recentVisits.length && <p style={{ color: C.muted }}>Aucune activité.</p>}
                  </ol>
                )}
                {tab === "machines" && (
                  <table className="w-full border-collapse">
                    <thead><tr className="text-left text-[11px] uppercase tracking-wide" style={{ color: C.muted }}><th className="pb-1.5 font-semibold">Machine</th><th className="pb-1.5 font-semibold">Marque · année</th><th className="pb-1.5 font-semibold">État</th></tr></thead>
                    <tbody>
                      {[...detail.machines].sort((a, b) => Number(needsAttention(b)) - Number(needsAttention(a))).map((m) => (
                        <tr key={m.equipementId} className="border-t" style={{ borderColor: "#E9ECEE" }}>
                          <td className="py-1.5 font-medium">{m.type}</td>
                          <td className="py-1.5" style={{ color: C.muted }}>{m.marque}{m.dateMiseEnService ? ` · ${m.dateMiseEnService.slice(0, 4)}` : ""}</td>
                          <td className="py-1.5">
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
                    <div className="text-xs font-semibold" style={{ color: C.barText }}>Envoyée à {brief.technicienNom}</div>
                    <BriefCard brief={brief} dark />
                  </div>
                ) : (
                  <p style={{ color: C.muted }}>La fiche de départ apparaît ici dès qu'une action est validée (pièce réservée, signalement, technicien affecté).</p>
                ))}
              </div>
            </div>
          )}
        </Panel>

        {/* ===== Colonne 3 : indicateurs + techniciens ===== */}
        <div className="flex min-h-0 flex-col gap-2">
          <Panel title="Résultats en direct">
            <div className="flex flex-col divide-y divide-[#E9ECEE]">
              <Kpi label="Gain par an (estimé)" value={state?.counters.recurringResultEurYr ?? 0} prefix="+" target={overview.tribunalTargets.recurringResultTargetEurYr} note="objectif +1 000 000 € / an avant le 30/06/2027" big />
              <Kpi label="Argent récupéré (simulé)" value={state?.counters.cashUnlockedEur ?? 0} note={`sur ${eur0(overview.tribunalTargets.potentialCashPoolEur)} récupérables`} />
              <Kpi label="Économies (estimées)" value={state?.counters.oneTimeSavingsEur ?? 0} note={`${state?.counters.savCallsAvoided ?? 0} appels évités`} />
            </div>
          </Panel>
          <Panel title="Techniciens" grow>
            <div className="p-3"><Fleet compact /></div>
            <div className="border-t px-3 pb-3 pt-2" style={{ borderColor: C.line }}>
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide" style={{ color: C.muted }}>Interventions prévues</div>
              {heroes.map((h) => {
                const v = heroDetails[h.clientRef]?.liveVisits[0];
                if (!v) return null;
                return (
                  <button key={h.clientRef} onClick={() => setSelected(h.clientRef)} className={`flex w-full items-center gap-2.5 rounded px-1.5 py-1.5 text-left ${h.clientRef === selected ? "bg-[#E4F1EC]" : "hover:bg-[#F4F6F7]"}`}>
                    <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#1F3A3D] text-[11px] font-bold text-white" aria-hidden="true">{v.technicienNom.split(" ").map((w) => w[0]).join("").slice(0, 2)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{v.technicienNom}</span>
                      <span className="block truncate text-xs" style={{ color: C.muted }}>{displayName(h.name)} · {dayLabel(v.datePrevue).replace(/^\w+ /, "")} {slotLabel(v.creneauPrevu)}</span>
                    </span>
                    <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: PRIO[v.priorite]?.color ?? PRIO.info.color }} title={PRIO[v.priorite]?.label} />
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => {
                if (confirm("Remettre la démo à zéro ?")) reset();
              }}
              className="mx-3 mb-3 flex h-8 w-[calc(100%-24px)] items-center justify-center gap-1.5 rounded border bg-white text-xs font-semibold hover:bg-[#F4F6F7]"
              style={{ borderColor: C.line }}
            >
              <RotateCcw size={13} aria-hidden="true" /> Remettre la démo à zéro
            </button>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Panel({ title, right, grow = false, children }: { title: string; right?: React.ReactNode; grow?: boolean; children: React.ReactNode }) {
  return (
    <section className={`flex min-h-0 flex-col overflow-hidden rounded-md border bg-white shadow-[0_1px_2px_rgba(16,24,32,0.06)] ${grow ? "flex-1" : ""}`} style={{ borderColor: C.line }}>
      <header className="flex h-10 flex-none items-center justify-between gap-2 border-b px-3" style={{ borderColor: C.line, background: C.head }}>
        <h2 className="text-[13px] font-bold">{title}</h2>
        {right}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[112px_1fr] items-baseline gap-2">
      <dt className="text-right text-xs" style={{ color: C.muted }}>{label}</dt>
      <dd className="min-w-0 font-medium">{children}</dd>
    </div>
  );
}

function Journal({ who, when, accent = false, urgent = false, children }: { who: string; when: string; accent?: boolean; urgent?: boolean; children: React.ReactNode }) {
  return (
    <li className="relative flex gap-3 pb-3 pl-1 last:pb-0">
      <span className="mt-1 h-2.5 w-2.5 flex-none rounded-full" style={{ background: urgent ? "#C8372D" : accent ? C.accent : "#AEB8C1" }} />
      <div className="min-w-0">
        <div className="text-[11px]" style={{ color: C.muted }}><strong className="font-semibold" style={{ color: urgent ? "#C8372D" : C.text }}>{who}</strong> · {when}</div>
        <div className="leading-snug">{children}</div>
      </div>
    </li>
  );
}

function Kpi({ label, value, note, prefix = "", target, big = false }: { label: string; value: number; note: string; prefix?: string; target?: number; big?: boolean }) {
  const { value: v, bumped } = useCountUp(value);
  return (
    <div className="px-3 py-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs" style={{ color: C.muted }}>{label}</span>
        <span key={bumped} className={`font-display font-bold tabular-nums ${big ? "text-[26px] text-[#12603F]" : "text-lg"} ${bumped ? "fp-bump" : ""}`}>{prefix}{Math.round(v).toLocaleString("fr-FR")} €</span>
      </div>
      {target ? (
        <div className="mt-1.5 h-2 rounded-full bg-[#E9ECEE]"><div className="h-2 rounded-full transition-all duration-1000" style={{ width: `${Math.min(100, Math.max(value ? 1 : 0, (value / target) * 100))}%`, background: C.accent }} /></div>
      ) : null}
      <div className="mt-0.5 text-[11px]" style={{ color: C.muted }}>{note}</div>
    </div>
  );
}
