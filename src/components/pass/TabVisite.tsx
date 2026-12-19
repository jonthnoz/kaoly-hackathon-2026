"use client";

import { useState } from "react";
import { CheckCircle2, PackageCheck, ShieldAlert, Volume2 } from "lucide-react";
import type { ClientPassDetail, LiveActionRecord, LiveVisitItem } from "@/lib/types";
import { postAction, speakFr } from "./api";
import { Btn, Card, DoneNote, Kicker, Pill, dayLabel, firstName, shortDate, slotLabel } from "./ui";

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
          <VisitCard key={v.planifId} client={client} visit={v} done={done} markDone={markDone} />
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
}: {
  client: ClientPassDetail;
  visit: LiveVisitItem;
  done: Record<string, string>;
  markDone: (key: string, value?: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [brief, setBrief] = useState<LiveActionRecord["techBrief"] | null>(null);

  const waitingPart = v.statut === "en_attente_piece";
  const partInStock = waitingPart && v.stockAvailableInternally;
  const needsReassign = v.isFgasViolation;
  const [analysis, setAnalysis] = useState<{
    candidate: NonNullable<LiveVisitItem["replacement"]>;
    reason: string;
    quote: string;
    source: string;
  } | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const replacement = analysis?.candidate ?? v.replacement;
  const previous = v.evidence?.find((entry) => entry.id === replacement?.caseId);

  async function analyze() {
    setBusy(true);
    try {
      const response = await fetch("/api/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientRef: client.clientRef, planifId: v.planifId }),
      });
      const result = response.ok && await response.json();
      if (result) setAnalysis(result);
      else setUnavailable(true);
    } catch {
      setUnavailable(true);
    } finally {
      setBusy(false);
    }
  }
  const unlockKey = `unlock:${v.planifId}`;
  const reassignKey = `reassign:${v.planifId}`;
  const confirmKey = `confirm:${v.planifId}`;
  const techName = done[reassignKey] && replacement ? replacement.nom : v.technicienNom;

  const confirmed = !!v.confirmedAt || !!done[confirmKey];

  async function run(type: "unlock_stock_part" | "fix_fgas_violation" | "confirm_visit", key: string) {
    setBusy(true);
    try {
      const state = await postAction({
        type, clientRef: client.clientRef, planifId: v.planifId, equipementId: v.equipementId,
        replacementId: type === "fix_fgas_violation" ? replacement?.matricule : undefined,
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
      : { label: "Technicien planifié", ok: true },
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
            <ShieldAlert size={20} aria-hidden="true" /> On change d'intervenant
          </div>
          <p className="text-sm leading-relaxed text-[#3A2416]">
            Cette intervention touche au gaz frigorigène ({v.equipementLabel}). Elle doit être faite par un frigoriste habilité.
            {v.isDoubleBooked && ` Le technicien prévu a ${v.doubleBookedCount} rendez-vous sur ce créneau.`}
          </p>
          {!replacement ? (
            <p>Aucun frigoriste disponible sur ce créneau. Contactez l’agence pour replanifier.</p>
          ) : done[reassignKey] ? (
            <DoneNote>{replacement.nom} prend le relais</DoneNote>
          ) : (
            <>
              <div className="rounded-xl bg-white p-3 text-sm text-[#142231]">
                <strong>{replacement.nom}</strong> · {replacement.availableCount} frigoriste{replacement.availableCount > 1 ? "s disponibles" : " disponible"}
                <p className="mt-1">{replacement.reason}</p>
                {previous && !analysis && (
                  <blockquote className="mt-2 border-l-2 border-[#08467F] pl-2 text-[#4A5866]">
                    « {previous.text} »<br />
                    <span className="text-xs">{previous.id}</span>
                  </blockquote>
                )}
                {analysis ? (
                  <div className="mt-2 border-t pt-2">
                    <strong>Avis de Claude</strong>
                    <p>{analysis.reason}</p>
                    <p className="mt-2">« {analysis.quote} »</p>
                    <p className="text-xs text-[#4A5866]">{analysis.source}</p>
                  </div>
                ) : unavailable ? (
                  <p className="mt-2">Analyse indisponible. Proposition du planning conservée.</p>
                ) : v.canAnalyze && (
                  <Btn kind="outline" disabled={busy} onClick={analyze}>
                    {busy ? "Analyse en cours…" : "Analyser les rapports avec Claude"}
                  </Btn>
                )}
                {!!v.evidence?.length && (
                  <details className="mt-2">
                    <summary className="cursor-pointer font-semibold text-[#08467F]">Voir les comptes rendus</summary>
                    {v.evidence.map((entry) => (
                      <p key={entry.id} className="mt-2"><strong>{entry.id}</strong> · {entry.text}</p>
                    ))}
                  </details>
                )}
              </div>
              <Btn kind="warn" disabled={busy} onClick={() => run("fix_fgas_violation", reassignKey)}>
                Confier à {replacement.nom}
              </Btn>
            </>
          )}
        </Card>
      )}

      <Card className="flex flex-col gap-2.5">
        <Kicker>Votre rendez-vous</Kicker>
        <div className="text-xl font-bold first-letter:uppercase">
          {dayLabel(v.datePrevue)}, {slotLabel(v.creneauPrevu)}
        </div>
        <div className="text-sm text-[#4A5866]">Technicien : {firstName(techName)}</div>
        {needsReassign && !done[reassignKey] ? (
          <p>Changement d’intervenant requis avant confirmation.</p>
        ) : confirmed ? (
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
