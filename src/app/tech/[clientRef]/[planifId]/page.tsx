import type { Metadata } from "next";
import TechApp from "@/components/tech/TechApp";
import Guide from "@/components/guide/Guide";

export const metadata: Metadata = { title: "Froid-Pass — technicien" };

export default async function TechPage({ params }: { params: Promise<{ clientRef: string; planifId: string }> }) {
  const { clientRef, planifId } = await params;
  return (
    <>
      <TechApp clientRef={decodeURIComponent(clientRef)} planifId={decodeURIComponent(planifId)} />
      <Guide tour="tech" />
    </>
  );
}
