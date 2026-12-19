"use client";

import { useCallback, useEffect, useState } from "react";
import type { SharedStateResponse, WeatherResponse } from "@/lib/types";

/** État partagé (compteurs tribunal + dernières actions), rafraîchi toutes les `ms` millisecondes. */
export function useSharedState(ms = 2000) {
  const [state, setState] = useState<SharedStateResponse | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (res.ok) setState(await res.json());
    } catch {
      /* réseau indisponible : on garde la dernière valeur */
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, ms);
    return () => clearInterval(id);
  }, [refresh, ms]);

  const reset = useCallback(async () => {
    const res = await fetch("/api/state", { method: "DELETE" });
    if (res.ok) setState(await res.json());
  }, []);

  return { state, refresh, reset };
}

export function useWeather() {
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  useEffect(() => {
    fetch("/api/weather")
      .then((r) => (r.ok ? r.json() : null))
      .then(setWeather)
      .catch(() => setWeather(null));
  }, []);
  return weather;
}

/** Adresse publique de la fiche client (pour le QR code). */
export function useOrigin() {
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  return origin;
}
