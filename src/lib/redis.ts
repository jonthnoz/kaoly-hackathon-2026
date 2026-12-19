import type { LiveActionRecord, SharedStateResponse, TribunalCounters, TripState } from "./types";

const STATE_KEY = "froidpass:brevane2:shared_state:v1";

function emptyCounters(): TribunalCounters {
  return {
    oneTimeSavingsEur: 0,
    cashUnlockedEur: 0,
    recurringResultEurYr: 0,
    savCallsAvoided: 0,
    p1Prevented: 0,
    fgasFixed: 0,
    actionsCount: 0,
  };
}

function emptyState(storage: "upstash-redis" | "memory-fallback"): SharedStateResponse {
  return {
    storage,
    counters: emptyCounters(),
    recentActions: [],
    processed: {},
    rhythms: {},
    reviewed: {},
    callbacks: {},
    confirmedVisits: {},
    reassignedVisits: {},
    haccpLog: [],
    latestTechBrief: null,
    fgasChargePatches: {},
  };
}

// In-memory fallback for local dev or before Upstash env vars are linked in Vercel
let memoryState: SharedStateResponse = emptyState("memory-fallback");

function getUpstashConfig(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

async function upstashCommand(args: (string | number)[]): Promise<unknown> {
  const cfg = getUpstashConfig();
  if (!cfg) return null;
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Upstash HTTP ${res.status}`);
  }
  const data = (await res.json()) as { result?: unknown; error?: string };
  if (data.error) throw new Error(data.error);
  return data.result ?? null;
}

function parseState(raw: unknown): SharedStateResponse {
  const stored = typeof raw === "string" ? JSON.parse(raw) : {};
  // Keep the register and planning when migrating the demo's old mixed financial totals.
  if (stored.counters && stored.counters.oneTimeSavingsEur === undefined) {
    stored.counters = emptyCounters();
    stored.processed = {};
    for (const action of [...stored.recentActions].reverse() as LiveActionRecord[]) {
      const key = action.type + ":" + (action.planifId ?? action.invoiceNumber ?? action.equipementId ?? action.clientRef);
      if (stored.processed[key]) continue;
      stored.processed[key] = true;
      if (action.type === "renew_contract") stored.counters.recurringResultEurYr += action.recurringResultEurYr;
      if (action.type === "pay_invoice") stored.counters.cashUnlockedEur += action.cashUnlockedEur;
      if (action.type === "unlock_stock_part" || action.type === "fix_fgas_violation") {
        stored.counters.oneTimeSavingsEur += action.recurringResultEurYr;
      }
    }
    stored.counters.actionsCount = stored.recentActions.length;
  }
  return {
    ...emptyState("upstash-redis"),
    ...stored,
    storage: "upstash-redis",
  };
}

export async function readSharedState(): Promise<SharedStateResponse> {
  const cfg = getUpstashConfig();
  if (!cfg) {
    return { ...memoryState, storage: "memory-fallback" };
  }
  try {
    return parseState(await upstashCommand(["GET", STATE_KEY]));
  } catch {
    return { ...memoryState, storage: "memory-fallback" };
  }
}

function applyAction(current: SharedStateResponse, action: LiveActionRecord): SharedStateResponse {
  if (action.type === "set_rhythm" && action.rhythm) {
    return { ...current, rhythms: { ...current.rhythms, [action.clientRef]: action.rhythm } };
  }
  if (action.type === "review_machine") {
    const key = action.equipementId ?? action.clientRef;
    return { ...current, reviewed: { ...current.reviewed, [key]: action.timestamp } };
  }
  let callbacks = current.callbacks;
  if (action.type === "request_faas_switch" || action.type === "request_maintenance") {
    const { clientRef, timestamp, equipementId: equipment } = action;
    const key = equipment ?? clientRef;
    if (callbacks[key] && callbacks[key].timestamp > (current.reviewed[key] ?? "")) return current;
    callbacks = { ...callbacks, [key]: { clientRef, timestamp, equipment } };
  }
  const processed = { ...current.processed };
  if (["unlock_stock_part", "pay_invoice", "renew_contract"].includes(action.type)) {
    const id = action.planifId ?? action.invoiceNumber ?? action.equipementId ?? action.clientRef;
    const key = action.type + ":" + id;
    if (processed[key]) return current;
    processed[key] = true;
  }
  const confirmedVisits = { ...current.confirmedVisits };
  if (action.type === "confirm_visit" && action.planifId) {
    if (confirmedVisits[action.planifId]) return current;
    confirmedVisits[action.planifId] = action.timestamp;
  }

  const reassignedVisits = { ...current.reassignedVisits };
  if (action.type === "fix_fgas_violation" && action.planifId && action.replacementId) {
    if (reassignedVisits[action.planifId]) return current;
    reassignedVisits[action.planifId] = action.replacementId;
  }

  let haccpLog = current.haccpLog;
  if (action.type === "haccp_ok" || action.type === "haccp_signal_faible") {
    const { id, timestamp, clientRef, type, equipementId, temperatureC, symptomText } = action;
    haccpLog = [{ id, timestamp, clientRef, type, equipementId, temperatureC, symptomText }, ...haccpLog];
  }

  const nextCounters: TribunalCounters = {
    oneTimeSavingsEur: current.counters.oneTimeSavingsEur + action.oneTimeSavingsEur,
    cashUnlockedEur: Math.round((current.counters.cashUnlockedEur + action.cashUnlockedEur) * 100) / 100,
    recurringResultEurYr:
      Math.round((current.counters.recurringResultEurYr + action.recurringResultEurYr) * 100) / 100,
    savCallsAvoided: current.counters.savCallsAvoided + action.savCallsAvoided,
    p1Prevented: current.counters.p1Prevented + action.p1Prevented,
    fgasFixed: current.counters.fgasFixed + action.fgasFixed,
    actionsCount: current.counters.actionsCount + 1,
  };

  const nextPatches = { ...current.fgasChargePatches };
  if (action.type === "submit_fgas_charge" && action.equipementId && typeof action.chargeKg === "number") {
    nextPatches[action.equipementId] = action.chargeKg;
  }

  return {
    ...current,
    processed,
    callbacks,
    confirmedVisits,
    reassignedVisits,
    haccpLog,
    counters: nextCounters,
    recentActions: [action, ...current.recentActions].slice(0, 40),
    latestTechBrief: action.techBrief ?? current.latestTechBrief,
    fgasChargePatches: nextPatches,
  };
}

// Compare and set atomically so concurrent phones cannot overwrite one another.
const saveIfUnchanged = `
  if (redis.call("GET", KEYS[1]) or "") ~= ARGV[1] then return 0 end
  redis.call("SET", KEYS[1], ARGV[2])
  return 1
`;

export async function appendSharedAction(action: LiveActionRecord): Promise<SharedStateResponse> {
  if (!getUpstashConfig()) {
    memoryState = applyAction(memoryState, action);
    return memoryState;
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const raw = await upstashCommand(["GET", STATE_KEY]);
    const current = parseState(raw);
    const next = applyAction(current, action);
    if (next === current) return current;
    const saved = await upstashCommand([
      "EVAL", saveIfUnchanged, 1, STATE_KEY, typeof raw === "string" ? raw : "", JSON.stringify(next),
    ]);
    if (saved === 1) return next;
  }
  throw new Error("État modifié simultanément, veuillez réessayer");
}

export async function resetSharedState(): Promise<SharedStateResponse> {
  await resetTrips();
  const cfg = getUpstashConfig();
  memoryState = emptyState("memory-fallback");
  if (!cfg) {
    return memoryState;
  }
  try {
    await upstashCommand(["DEL", STATE_KEY]);
    return emptyState("upstash-redis");
  } catch {
    return memoryState;
  }
}

/* ---------- Suivi des trajets technicien : un hash Redis, une entrée par visite ---------- */

const TRIPS_KEY = "froidpass:brevane2:trips:v1";
const memoryTrips = new Map<string, TripState>();

export async function readTrip(planifId: string): Promise<TripState | null> {
  if (!getUpstashConfig()) return memoryTrips.get(planifId) ?? null;
  try {
    const raw = await upstashCommand(["HGET", TRIPS_KEY, planifId]);
    return typeof raw === "string" ? (JSON.parse(raw) as TripState) : null;
  } catch {
    return memoryTrips.get(planifId) ?? null;
  }
}

export async function writeTrip(trip: TripState): Promise<TripState> {
  memoryTrips.set(trip.planifId, trip);
  if (getUpstashConfig()) await upstashCommand(["HSET", TRIPS_KEY, trip.planifId, JSON.stringify(trip)]);
  return trip;
}

export async function resetTrips(): Promise<void> {
  memoryTrips.clear();
  if (getUpstashConfig()) await upstashCommand(["DEL", TRIPS_KEY]).catch(() => null);
}

export async function readAllTrips(): Promise<TripState[]> {
  if (!getUpstashConfig()) return [...memoryTrips.values()];
  try {
    const flat = (await upstashCommand(["HGETALL", TRIPS_KEY])) as string[] | null;
    const out: TripState[] = [];
    for (let i = 1; flat && i < flat.length; i += 2) out.push(JSON.parse(flat[i]) as TripState);
    return out;
  } catch {
    return [...memoryTrips.values()];
  }
}
