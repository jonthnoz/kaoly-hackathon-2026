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
  replacementId?: string;
  invoiceNumber?: string;
  chargeKg?: number;
  temperatureC?: number | null;
  symptomText?: string;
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

/** Registre HACCP partagé renvoyé par /api/pass (haccpLog), mis au format d'affichage. */
export function registerFromServer(client: ClientPassDetail): HaccpEntry[] {
  const label = (eq?: string) => client.machines.find((m) => m.equipementId === eq)?.type ?? "Machine";
  return (client.haccpLog ?? [])
    .map((e) => ({
      equipementId: e.equipementId ?? "",
      label: label(e.equipementId),
      temperatureC: e.temperatureC ?? null,
      status: (e.type === "haccp_ok" ? "ok" : "signal") as HaccpEntry["status"],
      note: e.symptomText ?? "",
      at: e.timestamp,
    }))
    .sort((a, b) => b.at.localeCompare(a.at));
}

/* ---------- Photo analysée par l'IA ---------- */

export interface VisionResult {
  available: boolean;
  usable?: boolean;
  symptoms?: string[];
  temperatureC?: number | null;
  summary?: string;
  confidence?: "haute" | "moyenne" | "faible";
}

/** Réduit la photo (côté le plus long 1024 px, JPEG) pour qu'elle parte vite depuis un téléphone. */
export async function shrinkPhoto(file: File, maxSide = 1024): Promise<{ base64: string; mediaType: "image/jpeg" }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
  return { base64: dataUrl.slice(dataUrl.indexOf(",") + 1), mediaType: "image/jpeg" };
}

export async function postVision(input: {
  clientRef: string;
  equipementId: string;
  imageBase64: string;
  mediaType: string;
  allowedSymptoms: string[];
}): Promise<VisionResult> {
  const res = await fetch("/api/vision", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) return { available: false };
  return res.json();
}
