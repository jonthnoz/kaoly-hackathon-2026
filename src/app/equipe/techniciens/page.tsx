import type { Metadata } from "next";
import { getOverview } from "@/lib/data";
import TeamTech from "@/components/desk/TeamTech";

export const metadata: Metadata = { title: "Froid-Pass — suivi des techniciens" };

export default function TechniciensPage() {
  return <TeamTech targets={getOverview().tribunalTargets} />;
}
