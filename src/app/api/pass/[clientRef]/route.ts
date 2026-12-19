import { studyFor, maintenanceFee } from "@/lib/portfolio";
import { NextRequest, NextResponse } from "next/server";
import { getClientDetail, withReportedCharge } from "@/lib/data";
import { planVisit } from "@/lib/dispatch";
import { readSharedState } from "@/lib/redis";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ clientRef: string }> }
) {
  const { clientRef } = await context.params;
  const detail = getClientDetail(clientRef);

  if (!detail) {
    return NextResponse.json(
      { error: `Client introuvable : ${clientRef}` },
      { status: 404 }
    );
  }

  // Apply live F-Gas charge patches stored in Upstash Redis (Living Loop Lyon)
  const shared = await readSharedState();
  const machines = detail.machines.map((m) =>
    withReportedCharge(m, shared.fgasChargePatches[m.equipementId])
  );

  const openInvoices = detail.openInvoices.filter(inv => !shared.processed["pay_invoice:" + inv.numero]);
  const study = studyFor(detail.clientRef);
  const callbackKey = study?.study ? study.id : detail.clientRef;
  return NextResponse.json({
    ...detail,
    study: study?.study || (study && study.gain <= 0) ? study : undefined,
    maintenanceFee: maintenanceFee(detail.clientRef),
    callbackRequested: !!shared.callbacks[callbackKey],
    openInvoices,
    overdueTotalTtc: openInvoices.reduce((total, inv) => total + (inv.daysOverdue > 0 ? inv.montantTtc : 0), 0),
    rhythm: shared.rhythms[detail.clientRef] ?? "daily",
    canReadPhoto: !!process.env.ANTHROPIC_API_KEY,
    liveVisits: detail.liveVisits.map((visit) => ({
      ...planVisit(visit, detail, shared.reassignedVisits[visit.planifId]),
      pickupRequested: !!shared.processed["unlock_stock_part:" + visit.planifId],
      confirmedAt: shared.confirmedVisits[visit.planifId],
    })),
    haccpLog: shared.haccpLog.filter((entry) => entry.clientRef === detail.clientRef),
    machines,
  });
}
