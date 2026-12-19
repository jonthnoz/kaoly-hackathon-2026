"use client";

import type { OverviewData } from "@/lib/types";
import AppNav from "./AppNav";
import Counters from "./Counters";
import Fleet from "./Fleet";
import { useSharedState } from "./useShared";

export default function TeamTech({ targets }: { targets: OverviewData["tribunalTargets"] }) {
  const { state } = useSharedState(3000);
  return (
    <div className="min-h-dvh bg-[#F3F5F7] text-[#142231]">
      <AppNav />
      <main className="mx-auto flex max-w-[1400px] flex-col gap-5 px-4 py-5 lg:px-8">
        <div>
          <h1 className="font-display text-2xl font-bold">Suivi des techniciens</h1>
          <p className="text-sm text-[#4A5866]">
            Chaque technicien fait avancer sa mission depuis son téléphone. Sa position GPS n'est partagée que pendant le trajet.
          </p>
        </div>
        <Fleet />
        <Counters counters={state?.counters} targets={targets} />
      </main>
    </div>
  );
}
