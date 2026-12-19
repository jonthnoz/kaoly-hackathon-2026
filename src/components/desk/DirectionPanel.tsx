"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { OverviewData, TribunalCounters } from "@/lib/types";
import { scenario } from "@/lib/scenario";
import { eur0 } from "@/components/pass/ui";

type Pool = typeof import("@/lib/portfolio").pool;

/** Volet « Direction » : objectif du tribunal, résultats en direct, scénario économique, coûts, et ce que disent les données. */
export default function DirectionPanel({ overview, pool, counters, onClose }: { overview: OverviewData; pool: Pool; counters?: TribunalCounters; onClose: () => void }) {
  const [rate, setRate] = useState(20);
  const [avoided, setAvoided] = useState(10);
  const result = scenario(pool, rate, avoided);
  const target = overview.tribunalTargets.recurringResultTargetEurYr;
  const c = counters;

  return (
    <div className="fixed inset-0 z-[1000] flex justify-end">
      <button aria-label="Fermer" onClick={onClose} className="fp-fade absolute inset-0 bg-[rgba(5,12,13,.45)]" />
      <aside data-guide="direction-panel" role="dialog" aria-modal="true" aria-labelledby="fp-direction-title" className="fp-drawer relative flex h-full w-full max-w-[720px] flex-col bg-white text-[#1D2B36] shadow-2xl">
        <header className="flex flex-none items-start justify-between gap-3 border-b border-[#D6DBDE] px-5 pb-3 pt-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-[#165A49]">Direction</div>
            <h2 id="fp-direction-title" className="font-display text-2xl font-bold leading-tight">Trésorerie et résultat annuel</h2>
            <p className="text-[13px] text-[#5B6B78]">Sauvegarde judiciaire : +1 000 000 € / an avant le 30/06/2027, sans embauche ni licenciement, moins de 10 000 € d’investissement.</p>
          </div>
          <button onClick={onClose} aria-label="Fermer" autoFocus className="flex h-9 w-9 flex-none items-center justify-center rounded-md hover:bg-[#F0F2F3]"><X size={20} /></button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 text-sm">
          <section className="mb-5">
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#5B6B78]">Résultats de la démo en direct</h3>
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                ["Gain par an (estimé)", `+${eur0(c?.recurringResultEurYr ?? 0)}`, `${Math.round(((c?.recurringResultEurYr ?? 0) / target) * 1000) / 10} % de l’objectif`],
                ["Argent récupéré (simulé)", eur0(c?.cashUnlockedEur ?? 0), `sur ${eur0(overview.tribunalTargets.potentialCashPoolEur)} récupérables`],
                ["Économies (estimées)", eur0(c?.oneTimeSavingsEur ?? 0), `${c?.savCallsAvoided ?? 0} appels évités`],
              ].map(([l, v, n]) => (
                <div key={l} className="rounded-lg border border-[#D6DBDE] p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#5B6B78]">{l}</div>
                  <div className="font-display text-xl font-bold tabular-nums">{v}</div>
                  <div className="text-xs text-[#5B6B78]">{n}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="mb-5 rounded-xl border border-[#D6DBDE] p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E7EBEF] pb-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-[#165A49]">Scénario économique</div>
                <h3 className="font-display text-lg font-bold">{eur0(result.recurring)} / an de contribution nette estimée à {rate} % d’adoption</h3>
              </div>
              <span className="rounded-full bg-[#E2F2EC] px-3 py-1 text-xs font-semibold text-[#165A49]">Écart à 1 M€ : {eur0(Math.max(0, target - result.recurring))}</span>
            </div>
          <div className="mt-4 grid gap-6 text-sm ">
            <div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block font-semibold">
                  Part du potentiel commercial réalisée · <span className="text-[#1F7A63]">{rate} %</span>
                  <input type="range" min="0" max="50" step="5" value={rate} onChange={e => setRate(Number(e.target.value))} className="mt-2 block w-full accent-[#1F7A63]" />
                </label>
                <label className="block font-semibold">
                  Revisites évitées · <span className="text-[#1F7A63]">{avoided} %</span>
                  <input type="range" min="0" max="25" step="5" value={avoided} onChange={e => setAvoided(Number(e.target.value))} className="mt-2 block w-full accent-[#1F7A63]" />
                </label>
              </div>

              <div className="mt-3 h-2.5 rounded-full bg-[#E7EBEF]" role="progressbar" aria-valuenow={Math.min(100, Math.round((result.recurring / target) * 100))} aria-valuemin={0} aria-valuemax={100} aria-label="Contribution estimée vers 1 M€">
                <div className="h-2.5 rounded-full bg-[#1F7A63] transition-all" style={{ width: `${Math.min(100, Math.max(2, (result.recurring / target) * 100))}%` }} />
              </div>

              <dl className="my-4 space-y-1.5 rounded-xl bg-[#F3F5F7] p-3.5">
                {[
                  ["Nouveaux contrats (clients ≥ 3 pannes)", result.acquisition],
                  ["Renouvellements contrats express échus", result.renewal],
                  ["Entretien inclus en location (FaaS)", result.service],
                  ["Frais directs de revisites évitées", result.productivity],
                  ["Abonnement Ratz (2 agences)", -result.subscription],
                ].map(([label, amount]) => (
                  <div key={String(label)} className="flex justify-between gap-3">
                    <dt className="text-[#3E4C59]">{label}</dt>
                    <dd className={`font-semibold tabular-nums ${Number(amount) < 0 ? "text-[#9A3A08]" : "text-[#142231]"}`}>{eur0(Number(amount))}</dd>
                  </div>
                ))}
                <div className="flex justify-between border-t border-[#D9DFE5] pt-2 text-base font-bold">
                  <dt>Contribution annuelle nette</dt>
                  <dd className="tabular-nums text-[#1F7A63]">{eur0(result.recurring)} / an</dd>
                </div>
              </dl>

              <p className="text-xs text-[#4A5866]">
                Hors récurrent : +{eur0(result.extra)} de marge ponctuelle estimée sur les contrôles gaz · Le rattrapage de facturation et les kits camion complètent la trajectoire vers +1 M€/an.
              </p>

              <details className="mt-3 text-xs text-[#4A5866]">
                <summary className="cursor-pointer font-semibold text-[#142231]">Hypothèses et capacité terrain</summary>
                <p className="mt-2">{pool.prospects} prospects à 40 % de marge, {pool.renewals} contrats échus à 65 %, {pool.financeable} locations possibles à 49 €/mois de service avec 40 % de marge moins 15 % des réparations perdues. {pool.checks} contrôles à confirmer à 40 %.</p>
                <p className="mt-1.5">Au moins {result.visits} visites à planifier à panier moyen. Sur {pool.returns} revisites, {avoided} % évitées libéreraient {result.saved} créneaux à 95 € de frais évitables chacun. Reste à absorber au moins {Math.max(0,result.visits-result.saved)} visites avant les contrôles.</p>
              </details>
            </div>

            <div className="flex flex-col gap-3">
              <div className="rounded-xl border border-[#D9DFE5] bg-[#F8FAFC] p-3.5">
                <div className="text-xs font-semibold uppercase tracking-wide text-[#4A5866]">Trésorerie S1 (séparée du résultat)</div>
                <div className="font-display mt-1 text-xl font-bold text-[#142231]">+{eur0(overview.counts.overdueInvoicesTtc * 0.05)}</div>
                <p className="mt-1 text-xs text-[#3E4C59]">
                  Pour 5 % encaissés sur les {eur0(overview.counts.overdueInvoicesTtc)} TTC d’impayés échus (à confirmer après revue des litiges).
                </p>
              </div>
            </div>
          </div>
          </section>

          <section>
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#5B6B78]">Ce qu’on dit chez Brévane, ce que montrent les données</h3>
            <div className="flex flex-col gap-3">
              {overview.mythsVsReality.map((m) => (
                <div key={m.id} className="rounded-lg border border-[#D6DBDE] p-3">
                  <div className="text-xs font-semibold text-[#5B6B78]">{m.actor}</div>
                  <div className="text-sm italic text-[#3E4C59]">{m.myth}</div>
                  <div className="text-[15px] font-semibold leading-snug">{m.reality}</div>
                  <div className="text-xs text-[#5B6B78]">{m.definition} · source : {m.source}</div>
                </div>
              ))}
            </div>
          </section>
          <details className="mt-5 border-t border-[#D6DBDE] pt-4 text-sm">
            <summary className="cursor-pointer font-semibold text-[#4A5866]">Kaoly · déploiement, pilote et coût IA</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#D9DFE5] bg-[#F8FAFC] p-3.5">
                <div className="text-xs font-semibold uppercase tracking-wide text-[#4A5866]">Offre pilote proposée · 30 jours</div>
                <div className="font-display mt-1 text-xl font-bold text-[#142231]">490 € HT / mois <span className="text-xs font-normal text-[#4A5866]">par agence</span></div>
                <p className="mt-1 text-xs text-[#3E4C59]">
                  20 sites en janvier · accès client inclus, registre partagé, planning SAV et suivi technicien (0 € de matériel).
                </p>
              </div>
              <div className="rounded-xl border border-[#D9DFE5] bg-[#F8FAFC] p-3.5">
                <div className="text-xs font-semibold uppercase tracking-wide text-[#4A5866]">Budget IA indicatif</div>
                <div className="font-display mt-1 text-xl font-bold text-[#142231]">~6 $ <span className="text-xs font-normal text-[#4A5866]">/ 1 000 photos (Sonnet)</span></div>
                <p className="mt-1 text-xs text-[#3E4C59]">
                  Lecture locale Tesseract gratuite sans clé · <a className="underline" href="https://platform.claude.com/docs/en/models/sonnet-5-5/overview" target="_blank" rel="noreferrer">Tarif Anthropic</a>.
                </p>
              </div>
            </div>
          </details>
        </div>
      </aside>
    </div>
  );
}
