import { NextResponse } from "next/server";
import { getOverview } from "@/lib/data";

export async function GET() {
  try {
    const overview = getOverview();
    return NextResponse.json(overview);
  } catch (err) {
    return NextResponse.json(
      { error: "Impossible de charger overview.json", details: String(err) },
      { status: 500 }
    );
  }
}
