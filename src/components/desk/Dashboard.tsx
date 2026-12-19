"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CalendarX2, ExternalLink, FileText, Gauge, Package, RotateCcw, Search, Smartphone, Thermometer, Truck, Wrench } from "lucide-react";
import type { ClientPassDetail, ClientsSearchResponse, MachineItem, OverviewData } from "@/lib/types";
import { Pill, dayLabel, displayName, eur0, plainHeadline, plainTag, slotLabel } from "@/components/pass/ui";
import BriefCard from "@/components/pass/BriefCard";
import AppNav from "./AppNav";
import Counters from "./Counters";
import Dispatch from "./Dispatch";
import Fleet from "./Fleet";
import { useSharedState } from "./useShared";

const HERO_ICON = { 1: Thermometer, 2: Package, 3: Gauge, 4: CalendarX2 } as const;

const FILTERS: { key: string; label: string }[] = [
  { key: "all", label: "Tous les clients" },
  { key: "stuck_part", label: "Pièce bloquée mais en stock" },
  { key: "lemon_r404a", label: "Machines à risque" },
  { key: "expired_contract", label: "Contrat échu" },
  { key: "lyon_fgas", label: "Lyon : info gaz manquante" },
  { key: "debtors", label: "Factures en retard" },
  { key: "live_week", label: "Visite cette semaine" },
];

const needsAttention = (m: MachineItem) =>
  m.isLemon || m.fgasStatus === "MISSING_CHARGE" || m.fgasStatus === "OVERDUE" || m.fgasStatus === "NEVER_CHECKED";

const VISIT_STATUS: Record<string, string> = { en_cours: "En cours", planifiee: "Planifiée", en_attente_piece: "En attente de pièce" };

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

/** Tableau de bord interne de l'agence, en 3 colonnes : signalements · dossier client · techniciens. */
export default function Dashboard({ overview }: { overview: OverviewData }) {
  const heroes = overview.heroes;
  const [selected, setSelected] = useState<string>(heroes[1]?.clientRef ?? heroes[0]?.clientRef ?? "CLI-15663");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [results, setResults] = useState<ClientsSearchResponse | null>(null);
  const [detail, setDetail] = useState<ClientPassDetail | null>(null);
  const { state, reset, refresh } = useSharedState(2000);
  const actions = state?.recentActions ?? [];

  useEffect(() => {
    if (!q.trim() && filter === "all") return setResults(null);
    const id = setTimeout(() => {
      fetch(`/api/clients?q=${encodeURIComponent(q.trim())}&filter=${filter}&limit=15`)
        .then((r) => r.json())
        .then(setResults)
        .catch(() => setResults(null));
    }, 200);
    return () => clearTimeout(id);
  }, [q, filter]);

  // Le dossier se recharge quand on change de client ou qu'une action arrive.
  const actionsCount = state?.counters.actionsCount ?? 0;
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

  const brief = actions.find((a) => a.clientRef === selected && a.techBrief)?.techBrief;
  const clientActions = actions.filter((a) => a.clientRef === selected).slice(0, 5);
  const visit = detail?.liveVisits[0];
  const attention = detail?.machines.filter(needsAttention) ?? [];
  const contract = detail?.contracts[0];

  return (
    <div className="flex min-h-dvh flex-col bg-[#EEF1F4] text-[#142231] xl:h-dvh xl:overflow-hidden">
      <AppNav />

      <div className="grid min-h-0 flex-1 gap-3 p-3 xl:grid-cols-[340px_minmax(0,1fr)_400px]">
        {/* ===== Colonne 1 : signalements ===== */}
        <Column title="Signalements" badge={actions.length ? `${actions.length} nouveau${actions.length > 1 ? "x" : ""}` : undefined}>
          <div className="flex flex-col gap-2 border-b border-[#E7EBEF] p-3">
            <label className="flex min-h-10 items-center gap-2 rounded-lg border border-[#D9DFE5] bg-white px-2.5">
              <Search size={16} className="text-[#4A5866]" aria-hidden="true" />
              <span className="sr-only">Chercher un client</span>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={`Chercher parmi ${(overview.counts.clientsTotal ?? overview.counts.uniqueSiretsTotal).toLocaleString("fr-FR")} clients`}
                className="w-full bg-transparent text-sm outline-none"
              />
            </label>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              aria-label="Filtrer les clients"
              className="min-h-9 rounded-lg border border-[#D9DFE5] bg-white px-2 text-[13px]"
            >
              {FILTERS.map((f) => (
                <option key={f.key} value={f.key}>{f.label}</option>
              ))}
            </select>
          </div>

          {results ? (
            <>
              <Group>{results.totalMatched.toLocaleString("fr-FR")} client(s) trouvé(s)</Group>
              {results.items.map((c) => (
                <Row key={c.clientRef} active={c.clientRef === selected} onClick={() => setSelected(c.clientRef)}
                  title={displayName(c.name)} sub={c.city}
                  tags={[c.hasStuckPartInStock && "pièce en stock", c.hasLemonOrR404a && "machine à risque", c.contractStatus === "échu non renouvelé" && "contrat échu", c.overdueTtc > 0 && `${eur0(c.overdueTtc)} en retard`].filter(Boolean) as string[]} />
              ))}
            </>
          ) : (
            <>
              {actions.length > 0 && <Group>En direct</Group>}
              {actions.slice(0, 6).map((a) => (
                <button
                  key={a.id}
                  onClick={() => setSelected(a.clientRef)}
                  className={`flex w-full flex-col gap-0.5 border-b border-[#E7EBEF] px-3 py-2.5 text-left ${Date.now() - new Date(a.timestamp).getTime() < 15000 ? "fp-new" : ""} ${a.clientRef === selected ? "bg-[#E6F0FA]" : "hover:bg-[#F7F9FA]"}`}
                >
                  <span className="flex items-center justify-between gap-2 text-xs text-[#4A5866]">
                    <span>{hhmm(a.timestamp)} · {displayName(a.clientName)}</span>
                    {/urgence/i.test(a.label) && <Pill tone="warn">Urgent</Pill>}
                  </span>
                  <span className="text-[13px] font-medium leading-snug">{a.label}</span>
                </button>
              ))}
              <Group>Dossiers à traiter</Group>
              {heroes.map((h) => {
                const I = HERO_ICON[h.heroNumber as 1 | 2 | 3 | 4] ?? Thermometer;
                return (
                  <button
                    key={h.clientRef}
                    onClick={() => setSelected(h.clientRef)}
                    className={`flex w-full gap-2.5 border-b border-[#E7EBEF] px-3 py-2.5 text-left ${h.clientRef === selected ? "bg-[#E6F0FA] shadow-[inset_3px_0_0_#0A58A8]" : "hover:bg-[#F7F9FA]"}`}
                  >
                    <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-[#E6F0FA] text-[#0A58A8]"><I size={16} aria-hidden="true" /></span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-[#08467F]">{plainTag(h.tag)}</span>
                      <span className="block text-sm font-semibold">{displayName(h.name)}</span>
                      <span className="block text-xs leading-snug text-[#4A5866]">{plainHeadline(h)}</span>
                    </span>
                  </button>
                );
              })}
            </>
          )}
        </Column>

        {/* ===== Colonne 2 : dossier client ===== */}
        <Column title="Dossier client">
          {!detail ? (
            <p className="p-4 text-sm text-[#4A5866]">Chargement du dossier…</p>
          ) : (
            <div className="flex flex-col gap-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold leading-tight">{displayName(detail.name)}</h1>
                  <div className="text-sm text-[#4A5866]">{detail.address}, {detail.city} · agence {detail.agence}</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a href={`/pass/${encodeURIComponent(detail.clientRef)}${visit ? "?tab=visite" : ""}`} className="flex min-h-9 items-center gap-1.5 rounded-lg border border-[#D9DFE5] bg-white px-3 text-[13px] font-semibold no-underline">
                    <Smartphone size={15} aria-hidden="true" /> Vue client
                  </a>
                  {visit && (
                    <a href={`/tech/${encodeURIComponent(detail.clientRef)}/${encodeURIComponent(visit.planifId)}`} className="flex min-h-9 items-center gap-1.5 rounded-lg border border-[#D9DFE5] bg-white px-3 text-[13px] font-semibold no-underline">
                      <Truck size={15} aria-hidden="true" /> Vue technicien
                    </a>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                <Tile label="Machines" value={String(detail.machines.length)} note={attention.length ? `${attention.length} à surveiller` : "toutes OK"} warn={attention.length > 0} />
                <Tile label="Prochaine visite" value={visit ? dayLabel(visit.datePrevue) : "Aucune"} note={visit ? slotLabel(visit.creneauPrevu) : "cette semaine"} />
                <Tile label="Contrat d'entretien" value={contract ? contract.formule : "Aucun"} note={contract ? (contract.statut === "actif" ? "actif" : contract.statut) : "à proposer"} warn={!contract || contract.statut !== "actif"} />
                <Tile label="Factures en retard" value={eur0(detail.overdueTotalTtc)} note={`${detail.openInvoices.length} ouverte(s)`} warn={detail.overdueTotalTtc > 0} />
              </div>

              {visit && (
                <Panel icon={<Wrench size={16} aria-hidden="true" />} title="Intervention en cours">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-semibold">{visit.equipementLabel}</span>
                    {visit.priorite === "P1" && <Pill tone="warn">Urgent</Pill>}
                    <Pill tone={visit.statut === "en_attente_piece" ? "warn" : "info"}>{VISIT_STATUS[visit.statut] ?? visit.statut}</Pill>
                  </div>
                  <div className="text-[13px] text-[#4A5866]">
                    Technicien : {visit.technicienNom}
                    {visit.pieceLibelle || visit.pieceAttendue ? ` · pièce : ${visit.pieceLibelle ?? visit.pieceAttendue}` : ""}
                  </div>
                </Panel>
              )}

              <Dispatch key={selected} clientRef={selected} refresh={refresh} />

              {brief && (
                <div className="flex flex-col gap-2 rounded-xl bg-[#142231] p-4 text-white">
                  <div className="text-[13px] font-semibold text-[#B9C6D3]">Fiche envoyée à {brief.technicienNom}</div>
                  <BriefCard brief={brief} dark />
                </div>
              )}

              {attention.length > 0 && (
                <Panel icon={<AlertTriangle size={16} aria-hidden="true" />} title="Machines à surveiller">
                  {attention.slice(0, 5).map((m) => (
                    <div key={m.equipementId} className="flex items-center justify-between gap-2 text-[13px]">
                      <span>{m.type} <span className="text-[#4A5866]">· {m.marque}{m.dateMiseEnService ? ` · ${m.dateMiseEnService.slice(0, 4)}` : ""}</span></span>
                      <Pill tone="warn">{m.isLemon ? `${m.breakdowns24m} pannes en 2 ans` : m.fgasStatus === "MISSING_CHARGE" ? "Info gaz à compléter" : "Contrôle de fuite"}</Pill>
                    </div>
                  ))}
                </Panel>
              )}

              <Panel icon={<FileText size={16} aria-hidden="true" />} title="Historique">
                {clientActions.map((a) => (
                  <div key={a.id} className="text-[13px] leading-snug"><span className="text-[#4A5866]">Aujourd'hui {hhmm(a.timestamp)} · </span><strong className="font-semibold">{a.label}</strong></div>
                ))}
                {detail.recentVisits.slice(0, 4).map((r) => (
                  <div key={r.id} className="text-[13px] leading-snug">
                    <span className="text-[#4A5866]">{new Date(r.date).toLocaleDateString("fr-FR")} · </span>
                    {r.priorite === "P1" && <span className="font-semibold text-[#9A3A08]">Urgence · </span>}
                    {r.symptome || r.type}
                  </div>
                ))}
                {!clientActions.length && !detail.recentVisits.length && <p className="text-[13px] text-[#4A5866]">Aucun historique.</p>}
              </Panel>
            </div>
          )}
        </Column>

        {/* ===== Colonne 3 : techniciens et résultats ===== */}
        <Column title="Techniciens & résultats">
          <div className="flex flex-col gap-3 p-3">
            <Fleet compact />
            <Counters counters={state?.counters} targets={overview.tribunalTargets} stacked />
            <button
              onClick={() => {
                if (confirm("Remettre la démo à zéro ?")) reset();
              }}
              className="flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-[#D9DFE5] bg-white px-3 text-[13px] font-medium"
            >
              <RotateCcw size={14} aria-hidden="true" /> Remettre la démo à zéro
            </button>
          </div>
        </Column>
      </div>
    </div>
  );
}

function Column({ title, badge, children }: { title: string; badge?: string; children: React.ReactNode }) {
  return (
    <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-[#D9DFE5] bg-white">
      <header className="flex flex-none items-center justify-between border-b border-[#D9DFE5] bg-[#F7F9FA] px-3 py-2">
        <h2 className="text-xs font-bold uppercase tracking-wide text-[#3E4C59]">{title}</h2>
        {badge && <span className="rounded-full bg-[#0A58A8] px-2 py-0.5 text-[11px] font-semibold text-white">{badge}</span>}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </section>
  );
}

function Group({ children }: { children: React.ReactNode }) {
  return <div className="bg-[#F7F9FA] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#4A5866]">{children}</div>;
}

function Row({ title, sub, tags, active, onClick }: { title: string; sub: string; tags: string[]; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`flex w-full flex-col border-b border-[#E7EBEF] px-3 py-2 text-left ${active ? "bg-[#E6F0FA]" : "hover:bg-[#F7F9FA]"}`}>
      <span className="text-sm font-semibold">{title} <span className="font-normal text-[#4A5866]">· {sub}</span></span>
      {tags.length > 0 && <span className="text-xs text-[#9A3A08]">{tags.join(" · ")}</span>}
    </button>
  );
}

function Tile({ label, value, note, warn = false }: { label: string; value: string; note: string; warn?: boolean }) {
  return (
    <div className="rounded-lg border border-[#E7EBEF] bg-[#F7F9FA] p-2.5">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-[#4A5866]">{label}</div>
      <div className="mt-0.5 text-[15px] font-bold first-letter:uppercase">{value}</div>
      <div className={`text-xs ${warn ? "font-semibold text-[#9A3A08]" : "text-[#4A5866]"}`}>{note}</div>
    </div>
  );
}

function Panel({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-[#E7EBEF] p-3">
      <div className="flex items-center gap-1.5 text-[13px] font-bold text-[#3E4C59]">{icon} {title}</div>
      {children}
    </div>
  );
}
