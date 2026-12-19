"use client";

import Logo from "@/components/Logo";
import { useEffect, useState } from "react";
import { Car, CheckCircle2, MapPin, Wrench } from "lucide-react";
import type { LiveVisitItem, TripResponse, TripStep } from "@/lib/types";
import { getTrip, postTrip } from "@/components/tech/trip";
import { Btn, Card, DoneNote, Kicker, dayLabel, firstName, slotLabel } from "./ui";
import TripMap from "./TripMap";

const LABELS: Record<TripStep, string> = {
  accepted: "Mission acceptée",
  part_ready: "Pièce chargée dans le camion",
  en_route: "En route vers chez vous",
  on_site: "Sur place",
  done: "Réparé",
};

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

/** Suivi du technicien en direct, côté client (actualisé toutes les 4 secondes). */
export default function TripTracker({ clientRef, visit, onProblem, onStarted }: { clientRef: string; visit: LiveVisitItem; onProblem: () => void; onStarted?: (started: boolean) => void }) {
  const [data, setData] = useState<TripResponse | null>(null);
  const [answer, setAnswer] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () => getTrip(clientRef, visit.planifId).then((r) => alive && r && setData(r));
    load();
    const id = setInterval(load, 4000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [clientRef, visit.planifId]);

  const trip = data?.trip;
  const steps = trip?.steps ?? {};
  const name = firstName(trip?.technicienNom ?? visit.technicienNom);
  const enRoute = !!steps.en_route && !steps.on_site;
  const clientOk = answer ?? trip?.clientOk ?? null;
  const started = !!steps.accepted;
  useEffect(() => onStarted?.(started), [started, onStarted]);

  const hasPart = !!(visit.pieceLibelle || visit.pieceAttendue);
  let headline = `Prévu ${dayLabel(visit.datePrevue)}, ${slotLabel(visit.creneauPrevu)}`;
  let Icon = Car;
  if (steps.done) [headline, Icon] = [`${name} a terminé la réparation`, CheckCircle2];
  else if (steps.on_site) [headline, Icon] = [`${name} est chez vous`, Wrench];
  else if (enRoute) [headline, Icon] = [data?.eta ? `${name} arrive dans ${data.eta.minutes} min` : `${name} est en route`, Car];
  else if (steps.part_ready) headline = `${name} a la pièce dans son camion, il part bientôt`;
  else if (steps.accepted) headline = hasPart ? `${name} a accepté, il passe prendre la pièce` : `${name} a accepté, il part bientôt`;

  async function reply(ok: boolean) {
    setAnswer(ok);
    await postTrip({ clientRef, planifId: visit.planifId, clientOk: ok });
    if (!ok) onProblem();
  }

  return (
    <Card data-guide="trip" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Kicker>Suivi en direct</Kicker>
        {enRoute && <span className="flex items-center gap-1.5 text-xs font-semibold text-[#146C3A]"><span className="h-2 w-2 animate-pulse rounded-full bg-[#146C3A]" />en direct</span>}
      </div>
      <div className="flex items-center gap-2.5">
        {enRoute ? <Logo state="live" size={26} /> : steps.done ? <Logo state="done" size={26} /> : <Icon size={22} className="flex-none text-[#1F7A63]" aria-hidden="true" />}
        <div className="font-display text-xl font-bold leading-snug">{headline}</div>
      </div>
      {started && (
        <div className="flex items-center gap-3 rounded-xl bg-[#F3F5F7] px-3 py-2.5">
          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-[#1F7A63] font-display text-base font-bold text-white" aria-hidden="true">{name.charAt(0)}</span>
          <div className="min-w-0 text-[13px] leading-snug">
            <div className="text-[15px] font-semibold">{name}</div>
            <div className="text-[#4A5866]">Technicien Brévane · {visit.equipementLabel}</div>
          </div>
        </div>
      )}
      {enRoute && data?.eta && (
        <div className="text-[13px] text-[#4A5866]">
          Arrivée vers {new Date(Date.now() + data.eta.minutes * 60_000).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })} · {data.eta.distanceKm} km
          {data.eta.source === "estimation" ? " (estimation)" : ""}
        </div>
      )}

      {enRoute && trip?.position && data?.destination && <TripMap tech={trip.position} home={data.destination} />}

      <ol className="flex flex-col gap-2">
        {(Object.keys(LABELS) as TripStep[]).filter((s) => s !== "part_ready" || hasPart).map((s) => (
          <li key={s} className="flex items-center gap-3 text-sm">
            <span key={steps[s] ? "on" : "off"} className={`h-3 w-3 flex-none rounded-full ${steps[s] ? "fp-step-on bg-[#146C3A]" : "border-2 border-[#D9DFE5]"}`} />
            <span className={steps[s] ? "font-medium" : "text-[#4A5866]"}>{LABELS[s]}</span>
            {steps[s] && <span className="ml-auto text-xs text-[#4A5866]">{hhmm(steps[s]!)}</span>}
          </li>
        ))}
      </ol>

      {!trip?.steps.en_route && data?.destination && (
        <div className="flex items-center gap-1.5 text-xs text-[#4A5866]">
          <MapPin size={13} aria-hidden="true" /> Vous verrez {name} arriver sur la carte dès son départ.
        </div>
      )}

      {steps.done && (
        <div data-guide="trip-confirm" className="flex flex-col gap-2.5 border-t border-[#E7EBEF] pt-3">
          {trip?.report && <p className="rounded-xl bg-[#F3F5F7] p-3 text-sm leading-relaxed">« {trip.report} » — {name}</p>}
          {clientOk === null ? (
            <>
              <div className="text-[15px] font-semibold">Tout fonctionne ?</div>
              <div className="grid grid-cols-2 gap-2.5">
                <Btn kind="success" onClick={() => reply(true)}>Oui</Btn>
                <Btn kind="outline" onClick={() => reply(false)}>Non</Btn>
              </div>
            </>
          ) : clientOk ? (
            <DoneNote>Merci ! Ajouté à l'historique de la machine.</DoneNote>
          ) : (
            <div className="text-sm font-semibold text-[#9A3A08]">C'est noté : faites un relevé, on revient vers vous en priorité.</div>
          )}
        </div>
      )}
    </Card>
  );
}
