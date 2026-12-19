import { NextRequest, NextResponse } from "next/server";
import { getClientDetail } from "@/lib/data";
import { runDiagnosis } from "@/lib/diagnose";
import type { DiagnosisRequest } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as DiagnosisRequest;
    if (
      typeof body?.clientRef !== "string" || !body.clientRef.trim() ||
      typeof body.symptomText !== "string" || !body.symptomText.trim() ||
      typeof body.equipementId !== "string" || !body.equipementId.trim() ||
      (body.temperatureC != null && !Number.isFinite(body.temperatureC))
    ) {
      return NextResponse.json(
        { error: "Client, équipement, symptôme ou température invalide" },
        { status: 400 }
      );
    }

    const client = getClientDetail(body.clientRef);
    if (!client) {
      return NextResponse.json(
        { error: `Client introuvable : ${body.clientRef}` },
        { status: 404 }
      );
    }

    const machine = client.machines.find((m) => m.equipementId === body.equipementId);
    if (!machine) {
      return NextResponse.json({ error: "Équipement introuvable" }, { status: 404 });
    }

    const diagnosis = await runDiagnosis(client, machine, body);
    return NextResponse.json(diagnosis);
  } catch (err) {
    return NextResponse.json(
      { error: "Erreur lors du diagnostic IA", details: String(err) },
      { status: 500 }
    );
  }
}
