import type { Metadata } from "next";
import PassApp, { type TabKey } from "@/components/pass/PassApp";
import Guide from "@/components/guide/Guide";

export const metadata: Metadata = {
  title: "Froid-Pass — ma fiche",
};

const TABS: TabKey[] = ["visite", "machines", "compte"];

export default async function PassPage({
  params,
  searchParams,
}: {
  params: Promise<{ clientRef: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { clientRef } = await params;
  const { tab } = await searchParams;
  const initialTab = TABS.includes(tab as TabKey) ? (tab as TabKey) : undefined;
  return (
    <>
      <PassApp clientRef={decodeURIComponent(clientRef)} initialTab={initialTab} />
      <Guide tour="client" />
    </>
  );
}
