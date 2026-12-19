import type { TripResponse, TripState, TripStep } from "@/lib/types";

export async function postTrip(body: {
  clientRef: string;
  planifId: string;
  step?: TripStep;
  report?: string;
  position?: { lat: number; lng: number; accuracyM: number | null };
  clientOk?: boolean;
}): Promise<{ trip: TripState } | null> {
  try {
    const res = await fetch("/api/trip", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}

export async function getTrip(clientRef: string, planifId: string): Promise<TripResponse | null> {
  try {
    const res = await fetch(`/api/trip?clientRef=${encodeURIComponent(clientRef)}&planifId=${encodeURIComponent(planifId)}`, { cache: "no-store" });
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}
