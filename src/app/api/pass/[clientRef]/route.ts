import { NextRequest, NextResponse } from "next/server";
import { getClientDetail } from "@/lib/data";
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
  const patches = shared.fgasChargePatches || {};

  const machines = detail.machines.map((m) => {
    const patchedCharge = patches[m.equipementId];
    if (typeof patchedCharge === "number" && patchedCharge > 0) {
      const teq = m.prg > 0 ? Math.round(((patchedCharge * m.prg) / 1000) * 100) / 100 : null;
      const banned = m.fluide === "R404A" && teq !== null && teq >= 40;
      const status =
        teq === null || teq < 5
          ? "EXEMPT"
          : m.dernierControleEtancheite
          ? "OK"
          : "NEVER_CHECKED";
      return {
        ...m,
        chargeKg: patchedCharge,
        teqCo2: teq,
        fgasStatus: status,
        r404aVirginRechargeBanned: banned,
      };
    }
    return m;
  });

  return NextResponse.json({
    ...detail,
    liveVisits: detail.liveVisits.map((visit) => ({
      ...visit,
      confirmedAt: shared.confirmedVisits[visit.planifId],
    })),
    haccpLog: shared.haccpLog.filter((entry) => entry.clientRef === detail.clientRef),
    machines,
  });
}
