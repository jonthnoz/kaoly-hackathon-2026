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
            Du relevé de température au départ du technicien.
          </h1>
          <p className="max-w-[760px] text-[15px] leading-relaxed text-[#3E4C59]">
            Une chambre froide est montée à +12 °C en janvier. Aujourd’hui, elle affiche −18 °C mais du givre apparaît. Que peut faire Brévane dès maintenant ?
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <a className="rounded-xl bg-[#0A58A8] px-5 py-3 font-semibold !text-white" href="/pass/CLI-14483?tab=machines&machine=EQ-156841">Essayer le relevé →</a>
            <a href="/stage" className="font-semibold">Démo à plusieurs</a>
            <a href="/equipe/parc" className="font-semibold">Suivi du parc</a>
          </div>
        </section>

        <section aria-label="Comment ça marche" className="grid gap-3 rounded-2xl bg-[#142231] p-5 text-white sm:grid-cols-4">
          {[
            ["1", "Le restaurant", "photographie l’afficheur et confirme la température."],
            ["2", "L’agence", "examine les écarts et décide s’il faut intervenir."],
            ["3", "Le technicien", "reçoit une fiche courte et un message vocal, puis part."],
            ["4", "Le client", "suit son arrivée en direct et confirme que tout marche."],
          ].map(([n, who, what]) => (
            <div key={n} className="flex gap-3">
              <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[#0A58A8] font-display text-sm font-bold">{n}</span>
              <p className="text-sm leading-snug text-[#D5DEE7]"><strong className="text-white">{who}</strong> {what}</p>
            </div>
          ))}
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          {SPACES.map(({ href, Icon, who, title, text }) => (
            <a key={href} href={href} className="group flex flex-col gap-2 rounded-2xl border border-[#D9DFE5] bg-white p-5 text-[#142231] no-underline transition hover:border-[#0A58A8]">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F0FA] text-[#0A58A8]"><Icon size={20} aria-hidden="true" /></span>
                <div>
                  <div className="text-xs font-semibold text-[#4A5866]">{who}</div>
                  <div className="text-[17px] font-bold">{title}</div>
                </div>
                <ArrowRight size={18} className="ml-auto text-[#8C99A6] transition group-hover:text-[#0A58A8]" aria-hidden="true" />
              </div>
              <p className="text-sm leading-relaxed text-[#3E4C59]">{text}</p>
            </a>
          ))}
        </section>

        <Counters counters={state?.counters} targets={overview.tribunalTargets} />
        <details className="rounded-2xl border border-[#D9DFE5] bg-white p-5">
          <summary className="cursor-pointer font-semibold">Direction · {eur0(result.recurring)}/an de contribution estimée à {rate} %</summary>
          <div className="mt-4 grid gap-6 text-sm sm:grid-cols-2">
            <div>
              <label className="block font-semibold">Part du potentiel commercial réalisée · {rate} %
                <input type="range" min="0" max="30" step="5" value={rate} onChange={e => setRate(Number(e.target.value))} className="mt-2 block w-full" />
              </label>
              <label className="mt-2 block font-semibold">Revisites évitées · {avoided} %
                <input type="range" min="0" max="15" step="5" value={avoided} onChange={e => setAvoided(Number(e.target.value))} className="mt-2 block w-full" />
              </label>
              <dl className="my-3 space-y-1">
                {[
                  ["Nouveaux contrats", result.acquisition],
                  ["Renouvellements", result.renewal],
                  ["Entretien en location", result.service],
                  ["Revisites évitées", result.productivity],
                  ["Deux agences", -result.subscription],
                ].map(([label, amount]) => <div key={label} className="flex justify-between"><dt>{label}</dt><dd>{eur0(Number(amount))}</dd></div>)}
              </dl>
              <output className="block text-xl font-bold">{eur0(result.recurring)}/an après abonnement</output>
              <p>Écart à l’objectif annuel de 1 M€ · {eur0(overview.tribunalTargets.recurringResultTargetEurYr - result.recurring)}.</p>
              <p className="mt-2">À part, {eur0(result.extra)} de marge ponctuelle sur les contrôles gaz.</p>
              <details className="mt-3"><summary className="cursor-pointer font-semibold">Hypothèses et capacité</summary>
                <p>{pool.prospects} prospects à 40 % de marge, {pool.renewals} contrats échus à 65 %, {pool.financeable} locations possibles à 49 €/mois de service avec 40 % de marge moins 15 % des réparations perdues. {pool.checks} contrôles à confirmer à 40 %.</p>
                <p className="mt-2">Au moins {result.visits} visites à planifier à panier moyen. Sur {pool.returns} revisites, {avoided} % évitées libéreraient {result.saved} créneaux à 95 € de frais évitables chacun. Reste à absorber au moins {Math.max(0,result.visits-result.saved)} visites avant les contrôles.</p>
              </details>
            </div>
            <div>
              <h2 className="mb-2 font-bold">Trésorerie du premier semestre</h2>
              <p className="mb-4">Encaisser 5 % des {eur0(overview.counts.overdueInvoicesTtc)} TTC échus d’ici juin avancerait {eur0(overview.counts.overdueInvoicesTtc * 0.05)} de trésorerie. Objectif à confirmer après examen des litiges.</p>
              <h2 className="mb-2 text-[15px] font-bold">Offre pilote proposée · 490 € HT par mois pour une agence</h2>
              <p>Accès client inclus, registre partagé, planning SAV et suivi technicien. Tester 30 jours sur 20 sites, puis comparer les appels et les revisites à des sites similaires.</p>
              <p className="mt-2">Lecture locale sans frais d’API. Avec Sonnet, 1 000 photos coûteraient environ 6 $ pour 2 000 jetons en entrée et 200 en sortie par photo. <a className="underline" href="https://platform.claude.com/docs/en/models/sonnet-5-5/overview">Tarif Anthropic</a></p>
            </div>
          </div>
        </details>
      </main>
    </div>
  );
}
