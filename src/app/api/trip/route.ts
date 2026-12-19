import { NextRequest, NextResponse } from "next/server";
import { getClientDetail } from "@/lib/data";
import { readAllTrips, readSharedState, readTrip, writeTrip } from "@/lib/redis";
import type { FleetItem, TripResponse, TripState, TripStep } from "@/lib/types";

/**
 * Suivi du technicien, façon livraison.
 * - Le téléphone du technicien (page /tech/...) fait avancer les étapes et partage sa vraie position GPS.
 * - Le téléphone du client lit l'état, la destination (adresse géocodée par la Géoplateforme IGN)
 *   et l'heure d'arrivée (itinéraire routier OSRM). La flotte agence inclut aussi un trajet de démonstration marqué simulated.
 */

const STEPS: TripStep[] = ["accepted", "part_ready", "en_route", "on_site", "done"];
const geoCache = new Map<string, { lat: number; lng: number; label: string } | null>();

async function geoSearch(params: string) {
  const res = await fetch(`https://data.geopf.fr/geocodage/search?${params}&limit=1`, { signal: AbortSignal.timeout(5000) });
  return (await res.json())?.features?.[0] ?? null;
}

/** Adresse → coordonnées, toujours dans la ville du client (sinon centre de la ville). */
async function geocode(address: string, city: string) {
  const q = `${address} ${city}`.trim();
  if (geoCache.has(q)) return geoCache.get(q)!;
  try {
    const town = await geoSearch(`q=${encodeURIComponent(city)}&type=municipality`);
    const street = town
      ? await geoSearch(`q=${encodeURIComponent(address)}&citycode=${town.properties.citycode}`)
      : await geoSearch(`q=${encodeURIComponent(q)}`);
    const f = street ?? town;
    const hit = f ? { lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], label: f.properties.label as string } : null;
    geoCache.set(q, hit);
    return hit;
  } catch {
    return null;
  }
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

async function eta(from: { lat: number; lng: number }, to: { lat: number; lng: number }): Promise<TripResponse["eta"]> {
  try {
    const res = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false`,
      { signal: AbortSignal.timeout(5000) },
    );
    const route = (await res.json())?.routes?.[0];
    if (route) return { minutes: Math.max(1, Math.round(route.duration / 60)), distanceKm: Math.round(route.distance / 100) / 10, source: "osrm" };
  } catch {
    /* routeur indisponible : estimation à vol d'oiseau ci-dessous */
  }
  const km = haversineKm(from, to) * 1.3; // détour routier moyen
  return { minutes: Math.max(1, Math.round((km / 25) * 60)), distanceKm: Math.round(km * 10) / 10, source: "estimation" };
}

const latest = (t: TripState) => Object.values(t.steps).sort().pop() ?? "";

function findVisit(clientRef: unknown, planifId: unknown) {
  if (typeof clientRef !== "string" || typeof planifId !== "string") return null;
  const client = getClientDetail(clientRef);
  const visit = client?.liveVisits.find((v) => v.planifId === planifId);
  return client && visit ? { client, visit } : null;
}

async function technicianName(visit: { planifId: string; technicienNom: string; candidates?: { matricule: string; nom: string }[] }) {
  const assigned = (await readSharedState()).reassignedVisits[visit.planifId];
  return visit.candidates?.find((c) => c.matricule === assigned)?.nom ?? visit.technicienNom;
}

const DEMO_TRIP = { clientRef: "CLI-19021", planifId: "PLAN-2026-0076" };
const AGENCE = { lat: 48.9301, lng: 2.2967 }; // agence Brévane de Gennevilliers
const LOOP_S = 25 * 60; // un aller simulé dure 25 min, puis recommence

async function simulatedTrip(): Promise<FleetItem | null> {
  const found = findVisit(DEMO_TRIP.clientRef, DEMO_TRIP.planifId);
  if (!found) return null;
  const destination = await geocode(found.client.address, found.client.city);
  if (!destination) return null;
  const now = Date.now();
  const p = ((now / 1000) % LOOP_S) / LOOP_S;
  const k = 0.1 + 0.85 * p; // ne touche jamais l'arrivée
  const position = { lat: AGENCE.lat + (destination.lat - AGENCE.lat) * k, lng: AGENCE.lng + (destination.lng - AGENCE.lng) * k, accuracyM: null, at: new Date(now).toISOString() };
  const started = new Date(now - p * LOOP_S * 1000).toISOString();
  const trip: TripState = {
    planifId: DEMO_TRIP.planifId,
    clientRef: DEMO_TRIP.clientRef,
    technicienNom: found.visit.technicienNom,
    steps: { accepted: started, part_ready: started, en_route: started },
    position,
    simulated: true,
  };
  const km = haversineKm(position, destination) * 1.3;
  return {
    trip,
    clientName: found.client.name,
    city: found.client.city,
    machine: found.visit.equipementLabel,
    destination,
    eta: { minutes: Math.max(1, Math.round((km / 25) * 60)), distanceKm: Math.round(km * 10) / 10, source: "estimation" },
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  // Vue équipe : toutes les missions en cours, avec destination et heure d'arrivée.
  if (searchParams.get("all") === "1") {
    const trips = (await readAllTrips()).filter((t) => Object.keys(t.steps).length > 0);
    const items: FleetItem[] = await Promise.all(
      trips.map(async (trip) => {
        const found = findVisit(trip.clientRef, trip.planifId);
        const destination = found ? await geocode(found.client.address, found.client.city) : null;
        const live = trip.steps.en_route && !trip.steps.on_site && trip.position && destination;
        return {
          trip,
          clientName: found?.client.name ?? trip.clientRef,
          city: found?.client.city ?? "",
          machine: found?.visit.equipementLabel ?? "",
          destination,
          eta: live ? await eta(trip.position!, destination!) : null,
        };
      }),
    );
    // Mission de démonstration : un technicien déjà en route à l'ouverture du tableau de bord,
    // pour que la carte vive. Trajet simulé (agence → client) et clairement marqué comme tel.
    if (!items.some((i) => i.trip.planifId === DEMO_TRIP.planifId)) {
      const sim = await simulatedTrip();
      if (sim) items.push(sim);
    }
    items.sort((a, b) => (latest(b.trip) > latest(a.trip) ? 1 : -1));
    return NextResponse.json({ items });
  }
  const found = findVisit(searchParams.get("clientRef"), searchParams.get("planifId"));
  if (!found) return NextResponse.json({ error: "Visite introuvable" }, { status: 404 });
  const trip = await readTrip(found.visit.planifId);
  const destination = await geocode(found.client.address, found.client.city);
  const live = trip?.steps.en_route && !trip.steps.on_site && trip.position && destination;
  return NextResponse.json({
    trip,
    destination,
    eta: live ? await eta(trip.position!, destination!) : null,
  } satisfies TripResponse);
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const found = findVisit(body?.clientRef, body?.planifId);
  if (!found) return NextResponse.json({ error: "Visite introuvable" }, { status: 404 });
  const { client, visit } = found;

  const trip: TripState = (await readTrip(visit.planifId)) ?? {
    planifId: visit.planifId,
    clientRef: client.clientRef,
    technicienNom: await technicianName(visit),
    steps: {},
  };
  const now = new Date().toISOString();

  if (body.step !== undefined) {
    const i = STEPS.indexOf(body.step);
    if (i < 0) return NextResponse.json({ error: "Étape inconnue" }, { status: 400 });
    // Les étapes s'enchaînent dans l'ordre ; on complète celles sautées avec la même heure.
    for (const s of STEPS.slice(0, i + 1)) trip.steps[s] ??= now;
    if (typeof body.report === "string") trip.report = body.report.slice(0, 280);
  }

  if (body.position) {
    const { lat, lng, accuracyM } = body.position;
    if (typeof lat !== "number" || typeof lng !== "number" || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return NextResponse.json({ error: "Position invalide" }, { status: 400 });
    }
    trip.position = { lat, lng, accuracyM: typeof accuracyM === "number" ? Math.round(accuracyM) : null, at: now };
  }

  if (typeof body.clientOk === "boolean" && trip.steps.done) trip.clientOk = body.clientOk;

  await writeTrip(trip);
  return NextResponse.json({ trip });
}

/** Remet un trajet à zéro (démo). */
export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const found = findVisit(searchParams.get("clientRef"), searchParams.get("planifId"));
  if (!found) return NextResponse.json({ error: "Visite introuvable" }, { status: 404 });
  const fresh: TripState = { planifId: found.visit.planifId, clientRef: found.client.clientRef, technicienNom: await technicianName(found.visit), steps: {} };
  await writeTrip(fresh);
  return NextResponse.json({ trip: fresh });
}
