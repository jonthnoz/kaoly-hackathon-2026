import { NextRequest, NextResponse } from "next/server";
import { getClientDetail } from "@/lib/data";
import { runDiagnosis } from "@/lib/diagnose";
import type { DiagnosisRequest } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as DiagnosisRequest;
    if (!body?.clientRef || !body?.symptomText) {
      return NextResponse.json(
        { error: "clientRef et symptomText sont requis" },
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

    const diagnosis = await runDiagnosis(client, body);
    return NextResponse.json(diagnosis);
  } catch (err) {
    return NextResponse.json(
      { error: "Erreur lors du diagnostic IA", details: String(err) },
      { status: 500 }
    );
  }
}
