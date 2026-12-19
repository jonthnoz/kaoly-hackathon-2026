"use client";

import { useState } from "react";
import { ArrowRight, Map, Smartphone, Truck, Users } from "lucide-react";
import type { OverviewData } from "@/lib/types";
import { scenario } from "@/lib/scenario";
import { eur0 } from "@/components/pass/ui";
import AppNav from "./AppNav";
import Counters from "./Counters";
import { useSharedState } from "./useShared";

const SPACES = [
  { href: "/client", Icon: Smartphone, who: "Le restaurateur", title: "Espace client", text: "Photographiez l’afficheur, signalez du givre ou suivez votre dépannage." },
  { href: "/technicien", Icon: Truck, who: "Le technicien", title: "Espace technicien", text: "Fiche de départ en 4 lignes, message vocal, mode conduite, arrivée détectée toute seule." },
  { href: "/equipe", Icon: Users, who: "Le planificateur SAV", title: "Planning SAV", text: "Repérez une pièce en stock ou réaffectez une visite en conflit." },
  { href: "/equipe/techniciens", Icon: Map, who: "Le responsable d’agence", title: "Suivi des techniciens", text: "Toutes les missions sur une carte : en route, sur place, terminé, et ce qu'en dit le client." },
];

export default function Home({ overview, pool }: { overview: OverviewData; pool: typeof import("@/lib/portfolio").pool }) {
  const [rate, setRate] = useState(20);
  const [avoided, setAvoided] = useState(10);
  const result = scenario(pool, rate, avoided);
  const { state } = useSharedState(3000);
  return (
    <div className="min-h-dvh bg-[#F3F5F7] text-[#142231]">
      <AppNav />
      <main className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-8 lg:px-8">
        <section className="flex flex-col gap-3">
          <h1 className="font-display max-w-[900px] text-3xl font-bold leading-tight lg:text-[40px]">
            Vendre du froid qui fonctionne.
          </h1>
          <p className="max-w-[780px] text-[15px] leading-relaxed text-[#3E4C59]">
            Le carnet HACCP gratuit transforme un geste quotidien en signal pour Brévane, sans capteur à installer — puis convertit les pannes répétées en contrats d’entretien ou machines entretenues au mois.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a className="rounded-xl bg-[#1F7A63] px-5 py-3 text-sm font-semibold !text-white shadow-sm transition hover:bg-[#165A49]" href="/pass/CLI-14483?tab=machines&machine=EQ-156841">
              Essayer le relevé (mobile) →
            </a>
            <a href="/stage" className="rounded-xl border border-[#D9DFE5] bg-white px-4 py-3 text-sm font-semibold text-[#142231] hover:border-[#1F7A63]">
              Démo à plusieurs (4 QR)
            </a>
            <a href="/equipe/parc" className="rounded-xl border border-[#D9DFE5] bg-white px-4 py-3 text-sm font-semibold text-[#142231] hover:border-[#1F7A63]">
              Suivi du parc
            </a>
            <a href="/pass/CLI-12939?tab=compte" className="px-2 py-2 text-sm font-semibold text-[#1F7A63] hover:underline">
              Cas vitrine Rungis (9 pannes)
            </a>
          </div>
        </section>

        <section aria-label="Comment ça marche" className="grid gap-3 rounded-2xl bg-[#142231] p-5 text-white sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["1", "Le restaurant", "photographie l’afficheur et confirme la température."],
            ["2", "L’agence", "examine les écarts et décide s’il faut intervenir."],
            ["3", "Le technicien", "reçoit une fiche courte et un message vocal, puis part."],
            ["4", "Le client", "suit son arrivée en direct et confirme que tout marche."],
          ].map(([n, who, what]) => (
            <div key={n} className="flex gap-3">
              <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#1F7A63] font-display text-sm font-bold">{n}</span>
              <p className="text-sm leading-snug text-[#D5DEE7]"><strong className="text-white">{who}</strong> {what}</p>
            </div>
          ))}
        </section>

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SPACES.map(({ href, Icon, who, title, text }) => (
            <a key={href} href={href} className="group flex flex-col gap-2 rounded-2xl border border-[#D9DFE5] bg-white p-4 text-[#142231] no-underline transition hover:border-[#1F7A63]">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-[#E2F2EC] text-[#1F7A63]"><Icon size={18} aria-hidden="true" /></span>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#4A5866]">{who}</div>
                  <div className="text-[15px] font-bold leading-tight">{title}</div>
                </div>
                <ArrowRight size={16} className="ml-auto flex-none text-[#8C99A6] transition group-hover:text-[#1F7A63]" aria-hidden="true" />
              </div>
              <p className="text-xs leading-relaxed text-[#3E4C59]">{text}</p>
            </a>
          ))}
        </section>

        <Counters counters={state?.counters} targets={overview.tribunalTargets} />

        <section aria-label="Simulateur Direction" className="rounded-2xl border border-[#D9DFE5] bg-white p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E7EBEF] pb-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-[#165A49]">Direction · Scénario économique</div>
              <h2 className="font-display text-xl font-bold text-[#142231]">
                {eur0(result.recurring)} / an de contribution nette estimée à {rate} % d’adoption
              </h2>
            </div>
            <span className="rounded-full bg-[#E2F2EC] px-3 py-1 text-xs font-semibold text-[#165A49]">
              Écart à l’objectif de 1 M€ : {eur0(Math.max(0, overview.tribunalTargets.recurringResultTargetEurYr - result.recurring))}
            </span>
          </div>

          <div className="mt-4 grid gap-6 text-sm lg:grid-cols-[1.2fr_1fr]">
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

              <div className="mt-3 h-2.5 rounded-full bg-[#E7EBEF]" role="progressbar" aria-valuenow={Math.min(100, Math.round((result.recurring / overview.tribunalTargets.recurringResultTargetEurYr) * 100))} aria-valuemin={0} aria-valuemax={100} aria-label="Contribution estimée vers 1 M€">
                <div className="h-2.5 rounded-full bg-[#1F7A63] transition-all" style={{ width: `${Math.min(100, Math.max(2, (result.recurring / overview.tribunalTargets.recurringResultTargetEurYr) * 100))}%` }} />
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
              <div className="rounded-xl border border-[#D9DFE5] bg-[#F8FAFC] p-3.5">
                <div className="text-xs font-semibold uppercase tracking-wide text-[#4A5866]">Offre pilote proposée · 30 jours</div>
                <div className="font-display mt-1 text-xl font-bold text-[#142231]">490 € HT / mois <span className="text-xs font-normal text-[#4A5866]">par agence</span></div>
                <p className="mt-1 text-xs text-[#3E4C59]">
                  20 sites en janvier · accès client inclus, registre partagé, planning SAV et suivi technicien (0 € de matériel).
                </p>
              </div>
              <div className="rounded-xl border border-[#D9DFE5] bg-[#F8FAFC] p-3.5">
                <div className="text-xs font-semibold uppercase tracking-wide text-[#4A5866]">Coût IA maîtrisé</div>
                <div className="font-display mt-1 text-xl font-bold text-[#142231]">~6 $ <span className="text-xs font-normal text-[#4A5866]">/ 1 000 photos (Sonnet)</span></div>
                <p className="mt-1 text-xs text-[#3E4C59]">
                  Lecture locale Tesseract gratuite sans clé · <a className="underline" href="https://platform.claude.com/docs/en/models/sonnet-5-5/overview" target="_blank" rel="noreferrer">Tarif Anthropic</a>.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
