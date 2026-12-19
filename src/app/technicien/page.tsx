import type { Metadata } from "next";
import { getClientDetail, getClientsIndex, getOverview } from "@/lib/data";
import TechPicker, { type Mission } from "@/components/tech/TechPicker";

export const metadata: Metadata = { title: "Froid-Pass — espace technicien" };

/** Missions réelles du planning du 1er au 5 décembre : d'abord les 4 cas, puis les autres visites. */
export default function TechnicienPage() {
  const heroRefs = getOverview().heroes.map((h) => h.clientRef);
  const others = getClientsIndex()
    .filter((c) => c.hasLiveVisit && !heroRefs.includes(c.clientRef))
    .slice(0, 16)
    .map((c) => c.clientRef);
  const missions: Mission[] = [];
  for (const ref of [...heroRefs, ...others]) {
    const c = getClientDetail(ref);
    for (const v of c?.liveVisits ?? []) {
      missions.push({
        clientRef: c!.clientRef,
        planifId: v.planifId,
        clientName: c!.name,
        city: c!.city,
        tech: v.technicienNom,
        date: v.datePrevue,
        slot: v.creneauPrevu,
        machine: v.equipementLabel,
        priority: v.priorite,
        hero: heroRefs.includes(ref),
      });
    }
  }
  return <TechPicker missions={missions} />;
}
