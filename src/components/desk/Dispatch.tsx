"use client";

import { useEffect, useState } from "react";
import type { DispatchCandidate, LiveVisitItem } from "@/lib/types";
import { fetchPass, postAction } from "@/components/pass/api";
import { Btn, Card, dayLabel, slotLabel } from "@/components/pass/ui";

export default function Dispatch({ clientRef, refresh }: { clientRef: string; refresh: () => void }) {
  const [pickup, setPickup] = useState<LiveVisitItem>();
  const [visit, setVisit] = useState<LiveVisitItem>();
  const [analysis, setAnalysis] = useState<{
    candidate: DispatchCandidate;
    reason: string;
    quote: string;
    source: string;
  }>();
  const [busy, setBusy] = useState<"analyze" | "assign">();
  const [error, setError] = useState("");
  const [assigned, setAssigned] = useState("");

  useEffect(() => {
    let active = true;
    fetchPass(clientRef).then((client) => {
      if (!active) return;
      setVisit(client.liveVisits.find((v) => v.isFgasViolation));
      setPickup(client.liveVisits.find((v) => v.statut === "en_attente_piece" && v.stockAvailableInternally));
    }).catch(() => { if (active) setError("Planning indisponible. Rouvrez la fiche."); });
    return () => { active = false; };
  }, [clientRef]);

  if (pickup && !visit) {
    const location = pickup.stockSameBranch ? pickup.stockSameBranch + " au dépôt de " + pickup.agence
      : pickup.stockVansSameBranch ? pickup.stockVansSameBranch + " en véhicule" : pickup.stockOtherBranch + " à transférer depuis l’autre agence";
    return <Card className="flex flex-col gap-3 border-[#A9D8BB] bg-[#E7F5EC]">
      <h2 className="text-lg font-bold text-[#11592F]">{pickup.pickupRequested ? "Pièce réservée pour le technicien" : "Visite bloquée · pièce disponible"}</h2>
      <p className="text-sm">{pickup.pieceLibelle || pickup.pieceAttendue} · {location}</p>
      <p>{pickup.technicienNom} · {dayLabel(pickup.datePrevue)} · {slotLabel(pickup.creneauPrevu)}</p>
      {!pickup.pickupRequested && <Btn disabled={!!busy} onClick={async () => {
        setBusy("assign");
        try {
          await postAction({ type: "unlock_stock_part", planifId: pickup.planifId, clientRef });
          setPickup({ ...pickup, pickupRequested: true });
          setError("");
          refresh();
        } catch { setError("Retrait non enregistré. Réessayez."); }
        finally { setBusy(undefined); }
      }}>Réserver la pièce pour le technicien</Btn>}
      {error && <p role="alert">{error}</p>}
    </Card>;
  }
  if (!visit) return error ? <Card>{error}</Card> : null;
  if (assigned) return <Card>Visite confiée à <strong>{assigned}</strong>. Le client peut confirmer son rendez-vous.</Card>;

  const tech = analysis?.candidate ?? visit.replacement;
  const previous = visit.evidence?.find((entry) => entry.id === tech?.caseId);
  const planifId = visit.planifId;

  async function run(action: "analyze" | "assign") {
    if (!tech) return;
    setBusy(action);
    setError("");
    try {
      if (action === "analyze") {
        const response = await fetch("/api/dispatch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clientRef, planifId }),
        });
        if (!response.ok) throw new Error();
        setAnalysis(await response.json());
      } else {
        const next = await postAction({ type: "fix_fgas_violation", clientRef, planifId, replacementId: tech.matricule });
        if (next.reassignedVisits[planifId] !== tech.matricule) {
          setError("Visite déjà réaffectée. Rouvrez la fiche.");
          return;
        }
        setAssigned(tech.nom);
        refresh();
      }
    } catch {
      setError(action === "analyze" ? "Analyse indisponible. Proposition du planning conservée." : "Réaffectation non enregistrée. Réessayez.");
    } finally {
      setBusy(undefined);
    }
  }

  return (
    <Card className="flex flex-col gap-3 border-[#F2C9AE] bg-[#FFF8F2] text-sm">
      <h2 className="text-base font-bold text-[#9A3A08]">Frigoriste à affecter</h2>
      <p>{dayLabel(visit.datePrevue)} · {slotLabel(visit.creneauPrevu)} · {visit.equipementLabel}</p>
      <p>{visit.technicienNom} ({visit.technicienId}) est technicien cuisine.
        {visit.isDoubleBooked && ` Il a ${visit.doubleBookedCount} visites au même créneau.`}</p>
      {tech ? (
        <>
          <div className="rounded-xl bg-white p-3">
            <strong>{tech.nom}</strong> · {tech.availableCount} frigoriste{tech.availableCount > 1 ? "s disponibles" : " disponible"}
            <p className="mt-1">{tech.reason}</p>
            {analysis && <p className="mt-2"><strong>Avis de Claude</strong> · {analysis.reason}</p>}
            {(analysis || previous) && (
              <blockquote className="mt-2 border-l-2 border-[#165A49] pl-2 text-[#4A5866]">
                « {analysis?.quote ?? previous?.text} »<br />
                <span className="text-xs">{analysis?.source ?? previous?.id}</span>
              </blockquote>
            )}
            <details className="mt-2">
              <summary className="cursor-pointer font-semibold text-[#165A49]">Voir les comptes rendus</summary>
              {visit.evidence?.map((entry) => <p key={entry.id} className="mt-2">{entry.id} · {entry.text}</p>)}
            </details>
          </div>
          {visit.canAnalyze && !analysis && (
            <Btn kind="outline" disabled={!!busy} onClick={() => run("analyze")}>
              {busy === "analyze" ? "Analyse en cours…" : "Analyser les rapports avec Claude"}
            </Btn>
          )}
          <p>Vérifier que le technicien a son attestation gaz avant le départ.</p>
          <Btn disabled={!!busy} onClick={() => run("assign")}>Confier à {tech.nom}</Btn>
          {error && <p role="alert">{error}</p>}
        </>
      ) : <p>Aucun technicien libre. Replanifiez le rendez-vous avec le client.</p>}
    </Card>
  );
}
