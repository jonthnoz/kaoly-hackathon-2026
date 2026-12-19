import { followUps } from "@/lib/portfolio";
import { readSharedState } from "@/lib/redis";

export async function GET() {
  return Response.json(followUps(await readSharedState()), {
    headers: { "Cache-Control": "no-store" },
  });
}
