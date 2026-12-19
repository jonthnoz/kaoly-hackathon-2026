import type { Metadata } from "next";
import { getOverview } from "@/lib/data";
import ClientPicker from "@/components/pass/ClientPicker";

export const metadata: Metadata = { title: "Froid-Pass — espace client" };

export default function ClientPage() {
  const o = getOverview();
  return <ClientPicker heroes={o.heroes} total={o.counts.clientsTotal ?? o.counts.uniqueSiretsTotal} />;
}
