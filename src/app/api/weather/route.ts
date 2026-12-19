import { NextResponse } from "next/server";
import type { WeatherCity, WeatherResponse } from "@/lib/types";

let cache: { expiresAt: number; payload: WeatherResponse } | null = null;

function weatherCodeToFr(code: number): string {
  if (code === 0) return "Ciel dégagé";
  if (code <= 3) return "Partiellement nuageux";
  if (code <= 48) return "Brouillard";
  if (code <= 67) return "Pluie";
  if (code <= 77) return "Neige";
  if (code <= 82) return "Averses";
  return "Orageux";
}

function riskFromMax(maxC: number): "Normal" | "Vigilance" | "Alerte Canicule" {
  if (maxC >= 32) return "Alerte Canicule";
  if (maxC >= 26) return "Vigilance";
  return "Normal";
}

async function fetchCity(
  city: "Paris" | "Lyon",
  lat: number,
  lon: number
): Promise<WeatherCity> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=temperature_2m_max&timezone=Europe%2FParis&forecast_days=1`;
  const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
  if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
  const data = (await res.json()) as {
    current?: { temperature_2m?: number; weather_code?: number };
    daily?: { temperature_2m_max?: number[] };
  };
  const temp = Math.round((data.current?.temperature_2m ?? 7) * 10) / 10;
  const maxC = Math.round((data.daily?.temperature_2m_max?.[0] ?? temp + 3) * 10) / 10;
  const code = data.current?.weather_code ?? 2;

  return {
    city,
    temperatureC: temp,
    maxTodayC: maxC,
    weatherLabel: weatherCodeToFr(code),
    heatwaveRisk: riskFromMax(maxC),
    summerContext: "Pics été Brévane : +53 % d'appels SAV et 19,3 % d'appels manqués (Aircall).",
  };
}

export async function GET() {
  if (cache && Date.now() < cache.expiresAt) {
    return NextResponse.json(cache.payload);
  }

  try {
    const [paris, lyon] = await Promise.all([
      fetchCity("Paris", 48.9333, 2.295), // Gennevilliers
      fetchCity("Lyon", 45.697, 4.8859), // Vénissieux
    ]);
    const payload: WeatherResponse = {
      source: "open-meteo-live",
      fetchedAt: new Date().toISOString(),
      cities: [paris, lyon],
    };
    cache = { expiresAt: Date.now() + 15 * 60 * 1000, payload };
    return NextResponse.json(payload);
  } catch {
    const fallback: WeatherResponse = {
      source: "fallback-seasonal",
      fetchedAt: new Date().toISOString(),
      cities: [
        {
          city: "Paris",
          temperatureC: 7.5,
          maxTodayC: 10.0,
          weatherLabel: "Nuageux (hiver)",
          heatwaveRisk: "Normal",
          summerContext: "Pics été Brévane : +53 % d'appels SAV et 19,3 % d'appels manqués (Aircall).",
        },
        {
          city: "Lyon",
          temperatureC: 6.2,
          maxTodayC: 9.5,
          weatherLabel: "Frais (hiver)",
          heatwaveRisk: "Normal",
          summerContext: "Pics été Brévane : +53 % d'appels SAV et 19,3 % d'appels manqués (Aircall).",
        },
      ],
    };
    return NextResponse.json(fallback);
  }
}
