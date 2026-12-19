import { NextRequest, NextResponse } from "next/server";
import { searchClients } from "@/lib/data";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const filter = searchParams.get("filter") || "all";
  const limit = Number(searchParams.get("limit") || "25");

  try {
    const result = searchClients({ q, filter, limit });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: "Erreur recherche clients", details: String(err) },
      { status: 500 }
    );
  }
}
