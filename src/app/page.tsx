import { getOverview } from "@/lib/data";

/**
 * Socle minimal de vérification Binôme A (sera remplacé par l'interface Split + Mobile PWA de Binôme B).
 * Permet le 1er déploiement Vercel live immédiat avec les vraies données ETL.
 */
export default function HomePage() {
  const overview = getOverview();

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <div className="rounded-2xl border border-sky-200 bg-white p-6 shadow-sm">
        <span className="inline-block rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-800">
          FROID-PASS · BRÉVANE 2.0 · API &amp; ETL LIVE
        </span>
        <h1 className="mt-3 text-2xl font-bold text-slate-900">
          Socle Data &amp; API prêt ({overview.counts.uniqueSiretsTotal.toLocaleString("fr-FR")} clients uniques)
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Export de référence : {overview.exportDate} · {overview.counts.equipmentsTotal.toLocaleString("fr-FR")} équipements ·{" "}
          {overview.counts.liveVisitsTotal} visites actives (1–5 déc. 2026) ·{" "}
          {overview.counts.liveStuckPartsInStock}/{overview.counts.liveStuckPartsTotal} pièces bloquées déjà en stock interne.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {overview.heroes.map((h) => (
            <a
              key={h.clientRef}
              href={`/api/pass/${h.clientRef}`}
              className="block rounded-xl border border-slate-200 p-4 transition hover:border-sky-400 hover:bg-sky-50/40"
            >
              <div className="text-xs font-semibold text-sky-700">
                Héros {h.heroNumber} · {h.tag}
              </div>
              <div className="mt-1 font-bold text-slate-900">
                {h.name} ({h.clientRef})
              </div>
              <div className="mt-1 text-xs text-slate-600">{h.headline}</div>
            </a>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-2 text-xs text-slate-500">
          <a href="/api/overview" className="underline">/api/overview</a> ·
          <a href="/api/clients?filter=heroes" className="underline">/api/clients</a> ·
          <a href="/api/state" className="underline">/api/state (Upstash Redis)</a> ·
          <a href="/api/weather" className="underline">/api/weather (Open-Meteo)</a> ·
          <a href="/api/attestation/CLI-14483/EQ-156841" className="underline">/api/attestation/CLI-14483/EQ-156841</a>
        </div>
      </div>
    </main>
  );
}
