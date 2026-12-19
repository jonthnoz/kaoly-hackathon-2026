import { assessReport } from "./diagnose";
import data from "./portfolio.json";
import { getClientDetail } from "./data";
import type { SharedStateResponse, Study } from "./types";

export const pool = data.pool;
const studies: Record<string, Study> = data.offers;
const fees: Record<string, number> = data.prospects;
export const maintenanceFee = (ref: string) => fees[ref];
export const studyFor = (ref: string) => studies[ref];

export function followUps(state: SharedStateResponse) {
  const rows = new Map<
    string,
    { clientRef: string; equipment?: string; title: string; at: string; priority: number; urgent?: boolean }
  >();
  for (const [clientRef, offer] of Object.entries(studies)) {
    if (offer.study)
      rows.set(offer.id, {
        clientRef,
        equipment: offer.id,
        title: "Remplacement à étudier",
        at: "",
        priority: 2,
      });
  }
  for (const [key, request] of Object.entries(state.callbacks)) {
    rows.set(key, {
      ...request,
      title: request.equipment ? "Rappel · remplacement" : "Rappel · entretien",
      at: request.timestamp,
      priority: 1,
    });
  }
  for (const e of state.haccpLog) {
    if (!e.equipementId || e.type !== "haccp_signal_faible") continue;
    const existing = rows.get(e.equipementId);
    if (
      existing?.priority === 0 ||
      (existing &&
        existing.at > (state.reviewed[e.equipementId] ?? "") &&
        e.timestamp <= (state.reviewed[e.equipementId] ?? ""))
    )
      continue;
    const value = e.temperatureC == null ? "" : e.temperatureC + " °C · ";
    const machine = getClientDetail(e.clientRef)?.machines.find(m => m.equipementId === e.equipementId);
    rows.set(e.equipementId, {
      urgent: !!machine && assessReport(machine, e.symptomText ?? "", e.temperatureC).urgent,
      clientRef: e.clientRef,
      equipment: e.equipementId,
      title: value + e.symptomText,
      at: e.timestamp,
      priority: 0,
    });
  }
  return [...rows.entries()]
    .map(([key, row]) => {
      const client = getClientDetail(row.clientRef)!;
      const machine = client.machines.find((m) => m.equipementId === row.equipment);
      const offer = studies[row.clientRef];
      const outstanding = client.openInvoices.filter(
        (inv) => inv.daysOverdue > 0 && !state.processed["pay_invoice:" + inv.numero],
      );
      return {
        ...row,
        urgent: !!row.urgent,
        key,
        name: client.name,
        city: client.city,
        machine: machine?.type,
        offer: offer?.id === row.equipment ? offer : undefined,
        overdue: outstanding.length,
        reviewed: !!state.reviewed[key] && state.reviewed[key] >= row.at,
        callback: state.callbacks[key]?.timestamp > (state.reviewed[key] ?? ""),
      };
    })
    .sort(
      (a, b) =>
        Number(a.reviewed) - Number(b.reviewed) ||
        Number(b.urgent) - Number(a.urgent) ||
        a.priority - b.priority ||
        b.at.localeCompare(a.at) ||
        (b.offer?.gain ?? 0) - (a.offer?.gain ?? 0),
    );
}

export type FollowUp = ReturnType<typeof followUps>[number];
