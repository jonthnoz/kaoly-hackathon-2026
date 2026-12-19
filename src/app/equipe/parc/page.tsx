"use client";

import { useEffect, useState } from "react";
import AppNav from "@/components/desk/AppNav";
import { postAction } from "@/components/pass/api";
import { displayName, eur0 } from "@/components/pass/ui";
import type { FollowUp } from "@/lib/portfolio";

export default function Parc() {
  const [rows, setRows] = useState<FollowUp[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [closed, setClosed] = useState(false);
  async function load() {
    try {
      const response = await fetch("/api/portfolio", { cache: "no-store" });
      if (!response.ok) throw Error();
      setRows(await response.json());
      setError("");
    } catch {
      setError("Suivi indisponible. Nouvelle tentative en cours.");
    }
  }
  useEffect(() => {
    load();
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, []);
  const visible = rows.filter(
    (row) =>
      row.reviewed === closed &&
      [row.name, row.clientRef, row.equipment, row.city]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <div className="min-h-dvh bg-[#F3F5F7] text-[#142231]">
      <AppNav />
      <main className="mx-auto max-w-4xl space-y-4 p-5">
        <h1 className="font-display text-3xl font-bold">Suivi du parc</h1>
        <p>Écarts et observations en premier, puis rappels et études de remplacement.</p>
        <div className="flex flex-wrap gap-2">
          <input
            aria-label="Chercher dans le parc"
            placeholder="Client, ville ou machine"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border bg-white px-4 py-3"
          />
          <button
            className="rounded-xl bg-[#142231] px-4 py-3 text-white"
            onClick={() => setClosed(!closed)}
          >
            {closed ? "À traiter" : "Dossiers traités"}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {!visible.length && <p>Aucun dossier dans cette sélection.</p>}
        {visible.map((r) => (
          <article key={r.key} className="rounded-2xl border border-[#D9DFE5] bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div
                  className={
                    r.priority === 0 ? "font-bold text-[#9A3A08]" : "font-bold text-[#165A49]"
                  }
                >
                  {r.title}
                </div>
                <h2 className="mt-1 text-lg font-bold">
                  {displayName(r.name)} · {r.city}
                </h2>
                <p className="text-sm text-[#4A5866]">
                  {[r.machine, r.equipment, r.clientRef].filter(Boolean).join(" · ")}
                </p>
              </div>
              {r.offer && (
                <div className="text-sm">
                  {r.offer.failures} pannes en deux ans
                  <strong className="block text-lg">
                    {r.offer.gain > 0 ? "Gain client " : "Surcoût client "}
                    {eur0(Math.abs(r.offer.gain))}/an estimé
                  </strong>
                </div>
              )}
            </div>
            {r.callback && r.priority === 0 && (
              <p className="mt-2 font-semibold">Le client demande également un rappel.</p>
            )}
            {r.offer && (
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer font-semibold">
                  Comparer réparation et location
                </summary>
                <p className="mt-2">
                  {eur0(r.offer.repairs)} de réparations par an sur deux exercices +{" "}
                  {eur0(r.offer.energy)} d’énergie potentiellement économisée −{" "}
                  {eur0(r.offer.rent * 12)} de loyer annuel. Vérifier la couverture du contrat et le
                  devis.
                </p>
              </details>
            )}
            {r.offer && r.overdue > 0 && (
              <p className="mt-2 text-sm text-[#9A3A08]">
                Factures échues à vérifier avant financement.
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <a
                className="font-semibold text-[#165A49]"
                href={
                  "/pass/" +
                  r.clientRef +
                  (r.priority === 0 ? "?tab=machines&machine=" + r.equipment : "?tab=compte")
                }
              >
                Ouvrir la fiche →
              </a>
              {!r.reviewed && (
                <button
                  className="rounded-lg bg-[#E2F2EC] px-3 py-2 font-semibold text-[#165A49]"
                  onClick={async () => {
                    try {
                      await postAction({
                        type: "review_machine",
                        clientRef: r.clientRef,
                        equipementId: r.equipment,
                      });
                      await load();
                    } catch {
                      setError("Traitement non enregistré. Réessayez.");
                    }
                  }}
                >
                  Marquer traité
                </button>
              )}
            </div>
          </article>
        ))}
      </main>
    </div>
  );
}
