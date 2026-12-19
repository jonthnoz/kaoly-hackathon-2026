"use client";

import { ArrowRight, Map, Smartphone, Truck, Users } from "lucide-react";
import type { OverviewData } from "@/lib/types";
import AppNav from "./AppNav";
import Counters from "./Counters";
import { useSharedState } from "./useShared";

const SPACES = [
  { href: "/client", Icon: Smartphone, who: "Le restaurateur", title: "Espace client", text: "Photographiez l’afficheur, signalez du givre ou suivez votre dépannage." },
  { href: "/technicien", Icon: Truck, who: "Le technicien", title: "Espace technicien", text: "Fiche de départ en 4 lignes, message vocal, mode conduite, arrivée détectée toute seule." },
  { href: "/equipe", Icon: Users, who: "Le planificateur SAV", title: "Planning SAV", text: "Repérez une pièce en stock ou réaffectez une visite en conflit." },
  { href: "/equipe/techniciens", Icon: Map, who: "Le responsable d’agence", title: "Suivi des techniciens", text: "Toutes les missions sur une carte : en route, sur place, terminé, et ce qu'en dit le client." },
];

export default function Home({ overview }: { overview: OverviewData }) {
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
          </div>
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
      </main>
    </div>
  );
}
