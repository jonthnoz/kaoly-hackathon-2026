"use client";

import { useState } from "react";
import { ShieldAlert } from "lucide-react";
import type { ClientPassDetail, LiveVisitItem } from "@/lib/types";
import { postAction } from "./api";
import { Btn, Card, DoneNote, Kicker, Pill, dayLabel, firstName, shortDate, slotLabel } from "./ui";
import TripTracker from "./TripTracker";

interface Props {
  client: ClientPassDetail;
  done: Record<string, string>;
  markDone: (key: string, value?: string) => void;
  goMachines: () => void;
}

export default function TabVisite({ client, done, markDone, goMachines }: Props) {
  const visits = client.liveVisits;

  return (
    <div className="flex flex-col gap-3.5">
      {visits.length === 0 ? (
        <Card className="flex flex-col gap-3">
          <div className="text-[17px] font-bold">Aucune visite prévue cette semaine</div>
          <p className="text-sm leading-relaxed text-[#4A5866]">
            Un frigo vous inquiète ? Faites un relevé : on passe avant la panne.
          </p>
          <Btn onClick={goMachines}>Faire un relevé</Btn>
        </Card>
      ) : (
        visits.map((v) => (
          <VisitCard key={v.planifId} client={client} visit={v} done={done} markDone={markDone} goMachines={goMachines} />
        ))
      )}

      {client.recentVisits.length > 0 && (
        <details className="rounded-xl bg-white p-4"><summary className="cursor-pointer font-semibold">Historique des interventions</summary>
        <div className="mt-3 flex flex-col gap-2.5">
          {client.recentVisits.map((r) => (
            <div key={r.id} className="flex gap-3 text-[13px] leading-snug">
              <span className="w-[78px] flex-none text-[#4A5866]">{shortDate(r.date)}</span>
              <span>
                {r.symptome || r.type.replace(/_/g, " ")}
                {r.priorite === "P1" && <span className="ml-1 font-semibold text-[#9A3A08]">· urgence</span>}
              </span>
            </div>
          ))}
        </div></details>
      )}
    </div>
  );
}

function VisitCard({
  client,
  visit: v,
  done,
  markDone,
  goMachines,
}: {
  client: ClientPassDetail;
  visit: LiveVisitItem;
  done: Record<string, string>;
  markDone: (key: string, value?: string) => void;
  goMachines: () => void;
}) {
  const [busy, setBusy] = useState(false);
  // Dès que le technicien a accepté, le suivi en direct devient la seule frise : on masque les anciennes étapes et le rendez-vous à confirmer.
  const [tripStarted, setTripStarted] = useState(false);

  const waitingPart = v.statut === "en_attente_piece";
  const partInStock = waitingPart && v.stockAvailableInternally;
  const needsReassign = v.isFgasViolation;
  const confirmKey = `confirm:${v.planifId}`;

  const confirmed = !!v.confirmedAt || !!done[confirmKey];

  async function confirmVisit() {
    setBusy(true);
    try {
      await postAction({
        type: "confirm_visit", clientRef: client.clientRef, planifId: v.planifId, equipementId: v.equipementId,
      });
      markDone(confirmKey);
    } catch {
      alert("Connexion impossible, réessayez.");
    } finally {
      setBusy(false);
    }
  }

  const steps = [
    { label: v.interventionOrigine ? "Premier passage fait" : "Demande reçue", ok: true },
    waitingPart
      ? { label: v.pickupRequested ? "Pièce réservée pour le technicien" : partInStock ? "Pièce disponible à l’agence" : "Pièce commandée", ok: !!v.pickupRequested }
      : { label: needsReassign ? "Recherche d’un technicien" : "Technicien planifié", ok: !needsReassign },
    { label: v.statut === "en_cours" ? "Technicien en route ou sur place" : "Passage du technicien", ok: v.statut === "en_cours" },
  ];

  return (
    <>
      {(!needsReassign || confirmed) && <TripTracker clientRef={client.clientRef} visit={v} onProblem={goMachines} onStarted={setTripStarted} />}
      <Card className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <Kicker>{v.type === "revisite" ? "Votre réparation" : v.type === "preventive" ? "Visite d'entretien" : "Votre dépannage"}</Kicker>
          {v.priorite === "P1" && <Pill tone="warn">Urgent</Pill>}
        </div>
        <div className="text-[17px] font-bold leading-snug">{v.equipementLabel}</div>
        {!tripStarted && <ol className="flex flex-col gap-2.5">
          {steps.map((s, i) => (
            <li key={s.label} className="flex items-center gap-3 text-sm">
              <span
                className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-sm font-bold ${
                  s.ok ? "bg-[#146C3A] text-white" : "border-2 border-[#1F7A63] text-[#1F7A63]"
                }`}
              >
                {s.ok ? "✓" : i + 1}
              </span>
              <span className={s.ok ? "font-medium" : ""}>{s.label}</span>
            </li>
          ))}
        </ol>}
      </Card>


      {needsReassign && (
        <Card className="flex flex-col gap-2 border-[#F2C9AE] bg-[#FFF8F2]">
          <div className="flex items-center gap-2 text-base font-bold text-[#9A3A08]">
            <ShieldAlert size={20} aria-hidden="true" /> Votre visite demande un technicien spécialisé
          </div>
          <p className="text-sm leading-relaxed">
            {v.replacement
              ? "Votre agence vérifie la disponibilité d’un spécialiste. Vous pourrez confirmer le créneau ici."
              : "Aucun technicien disponible sur ce créneau. Contactez l’agence pour choisir une autre date."}
          </p>
        </Card>
      )}

      {!tripStarted && <Card className="flex flex-col gap-2.5">
        <Kicker>Votre rendez-vous</Kicker>
        <div className="text-xl font-bold first-letter:uppercase">
          {dayLabel(v.datePrevue)}, {slotLabel(v.creneauPrevu)}
        </div>
        {!needsReassign && <div className="text-sm text-[#4A5866]">Technicien : {firstName(v.technicienNom)}</div>}
        {needsReassign ? null : confirmed ? (
          <DoneNote>Rendez-vous confirmé, pas besoin d'appeler</DoneNote>
        ) : (
          <Btn disabled={busy} onClick={confirmVisit}>
            Je confirme
          </Btn>
        )}
      </Card>}

    </>
  );
}
