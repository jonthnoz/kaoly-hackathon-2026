import { NextRequest, NextResponse } from "next/server";
import { getClientDetail } from "@/lib/data";
import { analyzeVisit } from "@/lib/dispatch";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const client = typeof body?.clientRef === "string" && getClientDetail(body.clientRef);
  if (!client) return NextResponse.json(null, { status: 404 });
  const visit = client.liveVisits.find((v) => v.planifId === body.planifId);
  if (!visit?.candidates?.length) return NextResponse.json(null, { status: 404 });
  const result = await analyzeVisit(visit, client);
  return NextResponse.json(result, { status: result ? 200 : 503 });
}
