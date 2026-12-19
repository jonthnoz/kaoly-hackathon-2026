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

  return NextResponse.json({
    ...detail,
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
