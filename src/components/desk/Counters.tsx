"use client";

import type { OverviewData, TribunalCounters } from "@/lib/types";
import { useCountUp } from "@/components/pass/useCountUp";

const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR");

function Num({ n, prefix = "" }: { n: number; prefix?: string }) {
  const { value, bumped } = useCountUp(n);
  return <span key={bumped} className={bumped ? "fp-bump" : ""}>{prefix}{fmt(value)} €</span>;
}

export default function Counters({
  counters,
  targets,
  big = false,
  stacked = false,
}: {
  counters: TribunalCounters | undefined;
  targets: OverviewData["tribunalTargets"];
  big?: boolean;
  stacked?: boolean;
}) {
  const c = counters ?? { oneTimeSavingsEur: 0, cashUnlockedEur: 0, recurringResultEurYr: 0, savCallsAvoided: 0, p1Prevented: 0, fgasFixed: 0, actionsCount: 0 };
  const pct = Math.min(100, (c.recurringResultEurYr / targets.recurringResultTargetEurYr) * 100);
  const num = big ? "text-6xl" : "text-4xl";

  return (
    <div className={`grid gap-3 ${stacked ? "" : "md:grid-cols-3"}`}>
      <div className="rounded-2xl border border-[#D9DFE5] bg-white p-5">
        <div className="text-[13px] font-semibold text-[#4A5866]">1 · Argent récupéré (simulé)</div>
        <div className={`font-display mt-1 font-bold tabular-nums ${num}`}><Num n={c.cashUnlockedEur} /></div>
        <div className="mt-1 text-[13px] text-[#4A5866]">
          Impayés et garanties à récupérer sur le parc · {fmt(targets.potentialCashPoolEur)} €
        </div>
      </div>
      <div className="rounded-2xl border border-[#D9DFE5] bg-white p-5">
        <div className="text-[13px] font-semibold text-[#4A5866]">2 · Gain par an (estimé)</div>
        <div className={`font-display mt-1 font-bold tabular-nums ${num}`}>
          <Num n={c.recurringResultEurYr} prefix="+" /><span className="text-lg font-semibold text-[#4A5866]"> / an</span>
        </div>
        <div className="mt-2 h-2 rounded-full bg-[#E7EBEF]" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Progression vers l'objectif tribunal">
          <div className="h-2 rounded-full bg-[#1F7A63] transition-all duration-1000 ease-out" style={{ width: `${Math.max(pct, c.recurringResultEurYr ? 1 : 0)}%` }} />
        </div>
        <div className="mt-1.5 text-[13px] text-[#4A5866]">Contrats renouvelés · objectif global +{fmt(targets.recurringResultTargetEurYr)} € / an avant le 30/06/2027</div>
      </div>
      <div className="rounded-2xl border border-[#D9DFE5] bg-white p-5">
        <div className="text-[13px] font-semibold text-[#4A5866]">3 · Économies ponctuelles (estimées)</div>
        <div className={`font-display mt-1 font-bold tabular-nums ${num}`}>
          <Num n={c.oneTimeSavingsEur} />
        </div>
        <div className="mt-1 text-[13px] text-[#4A5866]">
          Déplacements évitables · {fmt(c.savCallsAvoided)} appels évités estimés
        </div>
      </div>
    </div>
  );
}
