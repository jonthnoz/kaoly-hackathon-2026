import type { OverviewData, TribunalCounters } from "@/lib/types";

const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR");

export default function Counters({
  counters,
  targets,
  big = false,
}: {
  counters: TribunalCounters | undefined;
  targets: OverviewData["tribunalTargets"];
  big?: boolean;
}) {
  const c = counters ?? { cashUnlockedEur: 0, recurringResultEurYr: 0, savCallsAvoided: 0, p1Prevented: 0, fgasFixed: 0, actionsCount: 0 };
  const pct = Math.min(100, (c.recurringResultEurYr / targets.recurringResultTargetEurYr) * 100);
  const num = big ? "text-6xl" : "text-4xl";

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div className="rounded-2xl border border-[#D9DFE5] bg-white p-5">
        <div className="text-[13px] font-semibold text-[#4A5866]">1 · Cash débloqué</div>
        <div className={`font-display mt-1 font-bold tabular-nums ${num}`}>{fmt(c.cashUnlockedEur)} €</div>
        <div className="mt-1 text-[13px] text-[#4A5866]">
          Factures payées, ventes financées. Réservoir : {fmt(targets.potentialCashPoolEur)} € d'impayés échus.
        </div>
      </div>
      <div className="rounded-2xl border border-[#D9DFE5] bg-white p-5">
        <div className="text-[13px] font-semibold text-[#4A5866]">2 · Résultat annuel récurrent</div>
        <div className={`font-display mt-1 font-bold tabular-nums ${num}`}>
          +{fmt(c.recurringResultEurYr)} €<span className="text-lg font-semibold text-[#4A5866]"> / an</span>
        </div>
        <div className="mt-2 h-2 rounded-full bg-[#E7EBEF]" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Progression vers l'objectif tribunal">
          <div className="h-2 rounded-full bg-[#0A58A8] transition-all" style={{ width: `${Math.max(pct, c.recurringResultEurYr ? 1 : 0)}%` }} />
        </div>
        <div className="mt-1.5 text-[13px] text-[#4A5866]">Objectif tribunal : +{fmt(targets.recurringResultTargetEurYr)} € / an avant le 30/06/2027</div>
      </div>
      <div className="rounded-2xl border border-[#D9DFE5] bg-white p-5">
        <div className="text-[13px] font-semibold text-[#4A5866]">3 · Charge évitée</div>
        <div className={`font-display mt-1 font-bold tabular-nums ${num}`}>
          {fmt(c.savCallsAvoided)}<span className="text-lg font-semibold text-[#4A5866]"> appels</span>
        </div>
        <div className="mt-1 text-[13px] text-[#4A5866]">
          {c.p1Prevented} urgence{c.p1Prevented > 1 ? "s" : ""} évitée{c.p1Prevented > 1 ? "s" : ""} · {c.fgasFixed} dossier{c.fgasFixed > 1 ? "s" : ""} gaz réglé
          {c.fgasFixed > 1 ? "s" : ""} · sans embaucher, alors que l'intérimaire SAV part le 31/12
        </div>
      </div>
    </div>
  );
}
