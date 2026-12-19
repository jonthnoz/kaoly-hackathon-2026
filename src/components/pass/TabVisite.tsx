"use client";

import { useState } from "react";
import { CheckCircle2, PackageCheck, ShieldAlert, Volume2 } from "lucide-react";
import type { ClientPassDetail, LiveActionRecord, LiveVisitItem } from "@/lib/types";
import { postAction, speakFr } from "./api";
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
        <Card className="flex flex-col gap-2.5">
          <Kicker>Dernières interventions</Kicker>
          {client.recentVisits.slice(0, 5).map((r) => (
            <div key={r.id} className="flex gap-3 text-[13px] leading-snug">
              <span className="w-[78px] flex-none text-[#4A5866]">{shortDate(r.date)}</span>
              <span>
                {r.symptome || r.type.replace(/_/g, " ")}
                {r.priorite === "P1" && <span className="ml-1 font-semibold text-[#9A3A08]">· urgence</span>}
              </span>
            </div>
          ))}
        </Card>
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
  const [brief, setBrief] = useState<LiveActionRecord["techBrief"] | null>(null);

  const waitingPart = v.statut === "en_attente_piece";
  const partInStock = waitingPart && v.stockAvailableInternally;
  const needsReassign = v.isFgasViolation;
  const unlockKey = `unlock:${v.planifId}`;
  const confirmKey = `confirm:${v.planifId}`;

  const confirmed = !!v.confirmedAt || !!done[confirmKey];

  async function run(type: "unlock_stock_part" | "confirm_visit", key: string) {
    setBusy(true);
    try {
      const state = await postAction({
        type, clientRef: client.clientRef, planifId: v.planifId, equipementId: v.equipementId,
      });
      markDone(key);
      if (type !== "confirm_visit") setBrief(state.latestTechBrief ?? null);
    } catch {
      alert("Connexion impossible, réessayez.");
    } finally {
      setBusy(false);
    }
  }

  const where = [
    v.stockSameBranch > 0 && `${v.stockSameBranch} au dépôt de ${v.agence}`,
    v.stockVansSameBranch > 0 && `${v.stockVansSameBranch} dans les camions`,
    v.stockOtherBranch > 0 && `${v.stockOtherBranch} à l'autre agence`,
  ].filter(Boolean);

  const steps = [
    { label: v.interventionOrigine ? "Premier passage fait" : "Demande reçue", ok: true },
    waitingPart
      ? { label: done[unlockKey] || partInStock ? "Pièce trouvée en stock" : "Pièce commandée", ok: !!done[unlockKey] || partInStock }
      : { label: needsReassign ? "Recherche d’un frigoriste" : "Technicien planifié", ok: !needsReassign },
    { label: v.statut === "en_cours" ? "Technicien en route ou sur place" : "Passage du technicien", ok: v.statut === "en_cours" },
  ];

  return (
    <>
      <Card className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <Kicker>{v.type === "revisite" ? "Votre réparation" : v.type === "preventive" ? "Visite d'entretien" : "Votre dépannage"}</Kicker>
          {v.priorite === "P1" && <Pill tone="warn">Urgent</Pill>}
        </div>
        <div className="text-[17px] font-bold leading-snug">{v.equipementLabel}</div>
        <ol className="flex flex-col gap-2.5">
          {steps.map((s, i) => (
            <li key={s.label} className="flex items-center gap-3 text-sm">
              <span
                className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-sm font-bold ${
                  s.ok ? "bg-[#146C3A] text-white" : "border-2 border-[#0A58A8] text-[#0A58A8]"
                }`}
              >
                {s.ok ? "✓" : i + 1}
              </span>
              <span className={s.ok ? "font-medium" : ""}>{s.label}</span>
            </li>
          ))}
        </ol>
      </Card>

      {(!needsReassign || confirmed) && <TripTracker clientRef={client.clientRef} visit={v} onProblem={goMachines} />}

      {partInStock && (
        <Card className="flex flex-col gap-2 border-[#A9D8BB] bg-[#E7F5EC]">
          <div className="flex items-center gap-2 text-base font-bold text-[#11592F]">
            <PackageCheck size={20} aria-hidden="true" /> Bonne nouvelle : plus besoin d'attendre
          </div>
          <p className="text-sm leading-relaxed text-[#1B3A2A]">
            La pièce qu'il vous faut ({v.pieceLibelle || v.pieceAttendue}) est déjà chez nous : {where.join(", ")}.
          </p>
          {done[unlockKey] ? (
            <DoneNote>Pièce réservée pour votre réparation</DoneNote>
          ) : (
            <Btn kind="success" disabled={busy} onClick={() => run("unlock_stock_part", unlockKey)}>
              Utiliser cette pièce
            </Btn>
          )}
        </Card>
      )}

      {needsReassign && (
        <Card className="flex flex-col gap-2 border-[#F2C9AE] bg-[#FFF8F2]">
          <div className="flex items-center gap-2 text-base font-bold text-[#9A3A08]">
            <ShieldAlert size={20} aria-hidden="true" /> Votre visite nécessite un frigoriste
          </div>
          <p className="text-sm leading-relaxed">
            {v.replacement
              ? "Votre agence vérifie la disponibilité d’un spécialiste. Vous pourrez confirmer le créneau ici."
              : "Aucun frigoriste disponible sur ce créneau. Contactez l’agence pour replanifier."}
          </p>
        </Card>
      )}

      <Card className="flex flex-col gap-2.5">
        <Kicker>Votre rendez-vous</Kicker>
        <div className="text-xl font-bold first-letter:uppercase">
          {dayLabel(v.datePrevue)}, {slotLabel(v.creneauPrevu)}
        </div>
        {!needsReassign && <div className="text-sm text-[#4A5866]">Technicien : {firstName(v.technicienNom)}</div>}
        {needsReassign ? null : confirmed ? (
          <DoneNote>Rendez-vous confirmé, pas besoin d'appeler</DoneNote>
        ) : (
          <Btn disabled={busy} onClick={() => run("confirm_visit", confirmKey)}>
            Je confirme
          </Btn>
        )}
      </Card>

      {brief && (
        <Card className="flex flex-col gap-2 border-0 bg-[#142231] text-white">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <CheckCircle2 size={18} aria-hidden="true" /> {firstName(brief.technicienNom)} a été prévenu
          </div>
          <p className="text-[13px] leading-relaxed text-[#D5DEE7]">{brief.voiceScriptFr}</p>
          <Btn kind="light" onClick={() => speakFr(brief.voiceScriptFr)}>
            <Volume2 size={18} aria-hidden="true" /> Écouter son message
          </Btn>
        </Card>
      )}
    </>
  );
}
