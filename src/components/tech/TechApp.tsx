"use client";

import DemoTabs from "@/components/nav/DemoTabs";
import Logo from "@/components/Logo";
import { useCallback, useEffect, useRef, useState } from "react";
import { Car, CheckCircle2, LocateFixed, Navigation, RotateCcw } from "lucide-react";
import type { ClientPassDetail, LiveVisitItem, TripResponse, TripState, TripStep } from "@/lib/types";
import BriefCard from "@/components/pass/BriefCard";
import { fetchPass, speakFr } from "@/components/pass/api";
import { Btn, Card, dayLabel, displayName, slotLabel } from "@/components/pass/ui";
import { getTrip, postTrip } from "./trip";

function nextAction(step: "none" | TripStep, hasPart: boolean): { step: TripStep; label: string } | null {
  switch (step) {
    case "none": return { step: "accepted", label: "J'accepte la mission" };
    case "accepted": return hasPart ? { step: "part_ready", label: "La pièce est dans le camion" } : { step: "en_route", label: "Je pars" };
    case "part_ready": return { step: "en_route", label: "Je pars" };
    case "en_route": return { step: "on_site", label: "Je suis arrivé" };
    case "on_site": return { step: "done", label: "C'est réparé" };
    default: return null;
  }
}

function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

function currentStep(trip: TripState | null): "none" | TripStep {
  if (!trip) return "none";
  return (["done", "on_site", "en_route", "part_ready", "accepted"] as TripStep[]).find((s) => trip.steps[s]) ?? "none";
}

export default function TechApp({ clientRef, planifId }: { clientRef: string; planifId: string }) {
  const [client, setClient] = useState<ClientPassDetail | null>(null);
  const [trip, setTrip] = useState<TripState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState("");
  const [gps, setGps] = useState<{ state: "off" | "waiting" | "on" | "denied"; at?: number; accuracy?: number }>({ state: "off" });
  const watchId = useRef<number | null>(null);
  const lastSent = useRef(0);
  const [route, setRoute] = useState<Pick<TripResponse, "eta" | "destination">>({ eta: null, destination: null });
  const arrivedAuto = useRef(false);

  const visit: LiveVisitItem | undefined = client?.liveVisits.find((v) => v.planifId === planifId);
  const step = currentStep(trip);

  useEffect(() => {
    fetchPass(clientRef).then(setClient).catch((e: Error) => setError(e.message));
    fetch(`/api/trip?clientRef=${encodeURIComponent(clientRef)}&planifId=${encodeURIComponent(planifId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((r: TripResponse | null) => r && setTrip(r.trip));
  }, [clientRef, planifId]);

  const stopGps = useCallback(() => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    setGps((g) => (g.state === "denied" ? g : { state: "off" }));
  }, []);

  const startGps = useCallback(() => {
    if (!("geolocation" in navigator) || watchId.current !== null) return;
    setGps({ state: "waiting" });
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        setGps({ state: "on", at: Date.now(), accuracy: Math.round(pos.coords.accuracy) });
        if (Date.now() - lastSent.current < 10_000) return; // une position toutes les 10 s suffit
        lastSent.current = Date.now();
        postTrip({
          clientRef,
          planifId,
          position: { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracyM: pos.coords.accuracy },
        }).then((r) => r && setTrip(r.trip));
      },
      () => setGps({ state: "denied" }),
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 20_000 },
    );
  }, [clientRef, planifId]);

  // Partage GPS uniquement pendant le trajet.
  useEffect(() => {
    if (step === "en_route") startGps();
    else stopGps();
    return () => {
      if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    };
  }, [step, startGps, stopGps]);

  // Mode conduite : heure d'arrivée rafraîchie, et arrivée détectée automatiquement à moins de 150 m.
  useEffect(() => {
    if (step !== "en_route") return;
    arrivedAuto.current = false;
    const tick = () =>
      getTrip(clientRef, planifId).then((r) => {
        if (!r) return;
        setRoute({ eta: r.eta, destination: r.destination });
        const p = r.trip?.position;
        if (p && r.destination && !arrivedAuto.current && distanceM(p, r.destination) < 150) {
          arrivedAuto.current = true;
          speakFr("Vous êtes arrivé. Bonne intervention.");
          advance("on_site");
        }
      });
    tick();
    const id = setInterval(tick, 10_000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, clientRef, planifId]);

  async function advance(next: TripStep) {
    setBusy(true);
    try {
      lastSent.current = 0;
      if (next === "en_route" && client) speakFr(`C'est parti pour ${client.name}, à ${client.city}. Votre position est partagée avec le client. Bonne route.`);
      const r = await postTrip({ clientRef, planifId, step: next, report: next === "done" ? report.trim() : undefined });
      if (r) setTrip(r.trip);
    } finally {
      setBusy(false);
    }
  }

  async function resetDemo() {
    const r = await fetch(`/api/trip?clientRef=${encodeURIComponent(clientRef)}&planifId=${encodeURIComponent(planifId)}`, { method: "DELETE" });
    if (r.ok) setTrip((await r.json()).trip);
    setReport("");
  }

  if (error) return <Shell><Card>Mission introuvable : {error}</Card></Shell>;
  if (!client) return <Shell><div className="p-6 text-center text-[#4A5866]">Chargement…</div></Shell>;
  if (!visit) return <Shell><Card>Cette visite n'existe pas pour ce client.</Card></Shell>;

  const techName = trip?.technicienNom ?? visit.technicienNom;
  const part = visit.pieceLibelle || visit.pieceAttendue;
  const quand = `${dayLabel(visit.datePrevue)}, ${slotLabel(visit.creneauPrevu)}`;
  const brief = {
    technicienNom: techName,
    smsText: `${visit.planifId} · ${visit.datePrevue} ${visit.creneauPrevu} · ${client.name} · ${visit.equipementLabel}${part ? ` · ${part}` : ""}`,
    voiceScriptFr: `${quand} : ${client.name}, à ${client.city}. ${visit.equipementLabel}. ${part ? `Prenez : ${part.toLowerCase()}.` : "Prévoyez un diagnostic."}`,
    card: {
      quand: quand.charAt(0).toUpperCase() + quand.slice(1),
      ou: `${displayName(client.name)} · ${client.address}, ${client.city}`,
      quoi: visit.equipementLabel,
      prendre: part ? part : "Rien de précis : diagnostic sur place",
    },
  };
  const next = nextAction(step, !!part);
  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${client.address}, ${client.city}`)}`;

  const flow = (["accepted", "part_ready", "en_route", "on_site", "done"] as TripStep[]).filter((s) => s !== "part_ready" || part);
  const doneCount = flow.filter((s) => trip?.steps[s]).length;
  const STEP_LABEL: Record<TripStep, string> = { accepted: "Mission acceptée", part_ready: "Pièce dans le camion", en_route: "En route", on_site: "Sur place", done: "Réparé" };
  const headline = step === "none" ? "Nouvelle mission" : step === "done" ? "Mission terminée" : STEP_LABEL[step as TripStep];

  const footer = next ? (
    <Btn big kind={next.step === "done" ? "success" : "primary"} disabled={busy} onClick={() => advance(next.step)}>
      {next.label}
    </Btn>
  ) : (
    <div className="flex items-center gap-2.5 rounded-xl bg-[#E7F5EC] p-3 text-[#11592F]">
      <CheckCircle2 size={22} aria-hidden="true" />
      <div className="text-[13px] leading-snug">
        <div className="text-[15px] font-semibold">Mission terminée</div>
        {trip?.clientOk === true ? "Le client confirme : tout fonctionne." : trip?.clientOk === false ? "Le client signale que ça ne marche pas encore." : "En attente de la confirmation du client."}
      </div>
    </div>
  );

  return (
    <Shell name={techName} footer={footer}>
      {/* Où en est la mission */}
      <Card data-guide="tech-progress" className="flex flex-col gap-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <div className="font-display text-xl font-bold">{headline}</div>
          <div className="text-xs font-semibold text-[#5B6B78]">{doneCount}/{flow.length}</div>
        </div>
        <div className="flex gap-1" aria-hidden="true">
          {flow.map((s) => (
            <span key={s} className={`h-1.5 flex-1 rounded-full ${trip?.steps[s] ? "bg-[#1F7A63]" : "bg-[#E1E6E9]"}`} />
          ))}
        </div>
        <ol className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#5B6B78]">
          {flow.map((s) => {
            const at = trip?.steps[s];
            return (
              <li key={s} className={at ? "font-semibold text-[#165A49]" : ""}>
                {at ? "✓ " : ""}{STEP_LABEL[s]}{at ? ` ${new Date(at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })}` : ""}
              </li>
            );
          })}
        </ol>
      </Card>

      {step === "en_route" ? (
        <div data-guide="tech-drive" className="flex flex-col gap-2.5 rounded-xl bg-[#1F3A3D] p-4 text-white">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#A9C7C0]">
            <Car size={16} aria-hidden="true" /> Mode conduite · ne touchez pas le téléphone
          </div>
          <div className="font-display text-5xl font-bold">{route.eta ? `${route.eta.minutes} min` : "En route"}</div>
          <div className="text-[15px] leading-snug text-[#D5DEE7]">
            {displayName(client.name)}, {client.city}
            {route.eta ? ` · ${route.eta.distanceKm} km` : ""}
          </div>
          <div className="text-[13px] text-[#A9C7C0]">L'arrivée est détectée toute seule à moins de 150 m.</div>
          <div className={`flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] ${gps.state === "denied" ? "bg-[#5A2A10] text-[#FFD9C2]" : "bg-[#2B4C4F] text-[#D5DEE7]"}`}>
            <LocateFixed size={16} aria-hidden="true" />
            {gps.state === "on" && `Position partagée avec le client (précision ${gps.accuracy} m)`}
            {gps.state === "waiting" && "Recherche du GPS… autorisez la localisation"}
            {gps.state === "denied" && "GPS refusé : le client voit seulement les étapes"}
            {gps.state === "off" && "GPS inactif"}
          </div>
          <a href={mapsUrl} target="_blank" rel="noreferrer" className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white font-semibold text-[#1D2B36] no-underline">
            <Navigation size={18} aria-hidden="true" /> Ouvrir le GPS (Maps)
          </a>
        </div>
      ) : (
        <Card data-guide="tech-brief" className="flex flex-col gap-3">
          <div className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#5B6B78]">Votre fiche de départ</div>
          <BriefCard brief={brief} />
        </Card>
      )}

      {step === "on_site" && (
        <Card>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Un mot pour le client (facultatif)
            <textarea
              value={report}
              onChange={(e) => setReport(e.target.value)}
              rows={2}
              placeholder="Ex. joint de porte changé, température revenue à −19 °C"
              className="rounded-lg border border-[#D6DBDE] p-3 text-[15px] font-normal outline-none focus:border-[#1F7A63]"
            />
          </label>
        </Card>
      )}

      <button onClick={resetDemo} className="mx-auto mt-auto flex items-center gap-1.5 text-xs text-[#5B6B78]">
        <RotateCcw size={12} aria-hidden="true" /> Recommencer la mission (démo)
      </button>
    </Shell>
  );
}

function Shell({ name, children, footer }: { name?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#F0F2F3] md:flex md:flex-col md:items-center md:justify-center md:bg-[#E3E8EA] md:bg-[linear-gradient(rgba(20,34,49,.35),rgba(20,34,49,.35)),url(/bg/technique.jpg)] md:bg-cover md:bg-center md:px-4 md:py-5">
      <div className="mb-3 hidden w-full max-w-[640px] flex-col items-center gap-2 md:flex">
        <DemoTabs dark={false} />
        <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-xs font-medium text-[#3E4C59]">Vue téléphone · Technicien</span>
      </div>
      <div data-phone-frame className="mx-auto flex min-h-dvh max-w-[480px] flex-col bg-[#F3F5F7] text-[#142231] shadow-sm md:h-[min(830px,calc(100dvh-72px))] md:min-h-0 md:w-[410px] md:max-w-[410px] md:overflow-hidden md:rounded-[40px] md:border-[10px] md:border-[#16191C] md:shadow-2xl">
        <div className="hidden h-5 flex-none items-center justify-center bg-[#16191C] md:flex" aria-hidden="true">
          <span className="h-1.5 w-20 rounded-full bg-[#33383D]" />
        </div>
        <header data-guide="tech-header" className="flex-none bg-[#1F3A3D] px-5 py-4 text-white">
          <div className="flex items-center gap-2 text-xs text-[#A9C7C0]"><Logo size={18} /> Froid-Pass · Technicien</div>
          <div className="font-display text-xl font-bold">{name ? `Bonjour ${name.split(" ")[0]}` : "Mission"}</div>
        </header>
        <main className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">{children}</main>
        {footer && <div data-guide="tech-action" className="sticky bottom-0 flex-none border-t border-[#D6DBDE] bg-white p-3 pb-[max(12px,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>
  );
}
