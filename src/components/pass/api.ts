"use client";

import type {
  ClientPassDetail,
  DiagnosisRequest,
  DiagnosisResponse,
  LiveActionRecord,
  LiveActionType,
  SharedStateResponse,
} from "@/lib/types";

export async function fetchPass(clientRef: string): Promise<ClientPassDetail> {
  const res = await fetch(`/api/pass/${encodeURIComponent(clientRef)}`, { cache: "no-store" });
  if (!res.ok) throw new Error(res.status === 404 ? "introuvable" : "erreur");
  return res.json();
}

export interface ActionInput {
  type: LiveActionType;
  clientRef: string;
  equipementId?: string;
  planifId?: string;
  invoiceNumber?: string;
  chargeKg?: number;
  techBrief?: LiveActionRecord["techBrief"];
}

export async function postAction(input: ActionInput): Promise<SharedStateResponse> {
  const res = await fetch("/api/state", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error("action");
  return res.json();
}

export async function postDiagnose(input: DiagnosisRequest): Promise<DiagnosisResponse> {
  const res = await fetch("/api/diagnose", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error("diagnose");
  return res.json();
}

/** Lecture à voix haute en français (synthèse vocale du navigateur). */
export function speakFr(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "fr-FR";
  u.rate = 1;
  const fr = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith("fr"));
  if (fr) u.voice = fr;
  window.speechSynthesis.speak(u);
}

/** Petite mémoire locale (par téléphone) des actions déjà faites, pour l'affichage. */
export function loadDone(clientRef: string): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(`froidpass:done:${clientRef}`) || "{}");
  } catch {
    return {};
  }
}

export function saveDone(clientRef: string, done: Record<string, string>) {
  try {
    localStorage.setItem(`froidpass:done:${clientRef}`, JSON.stringify(done));
  } catch {
    /* stockage indisponible : on ignore */
  }
}

export interface HaccpEntry {
  equipementId: string;
  label: string;
  temperatureC: number | null;
  status: "ok" | "signal";
  note: string;
  at: string;
}

export function loadRegister(clientRef: string): HaccpEntry[] {
  try {
    return JSON.parse(localStorage.getItem(`froidpass:haccp:${clientRef}`) || "[]");
  } catch {
    return [];
  }
}

export function appendRegister(clientRef: string, entry: HaccpEntry): HaccpEntry[] {
  const next = [entry, ...loadRegister(clientRef)].slice(0, 50);
  try {
    localStorage.setItem(`froidpass:haccp:${clientRef}`, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return next;
}
