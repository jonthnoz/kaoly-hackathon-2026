"use client";

import { useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { OverviewData } from "@/lib/types";
import { displayName, plainHeadline, plainTag } from "@/components/pass/ui";
import Counters from "./Counters";
import { useOrigin, useSharedState } from "./useShared";

export default function Stage({ overview }: { overview: OverviewData }) {
  const display = useRef<HTMLDialogElement>(null);
  const origin = useOrigin();
  const { state } = useSharedState(1500);
  const last = state?.recentActions[0];

  return (
    <div className="min-h-dvh bg-[#142231] px-6 py-3 text-white 2xl:px-10 2xl:py-6">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-3 2xl:gap-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-sm font-medium text-[#B9C6D3]">Froid-Pass · Brévane 2.0</div>
            <h1 className="font-display text-3xl font-bold lg:text-4xl">Scannez un cas ou ouvrez sa fiche.</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#142231] transition hover:bg-[#E2F2EC]" onClick={() => display.current?.showModal()}>
              Thermomètre test (−18 °C)
            </button>
            <a href="/pass/CLI-12939?tab=compte" className="rounded-full border border-[#3A4D60] px-4 py-2 text-sm font-semibold text-white transition hover:border-white">
              Vitrine Rungis (9 pannes) →
            </a>
            <a href="/equipe/parc" className="px-2 py-2 text-sm font-semibold text-[#B9C6D3] hover:text-white">Suivi parc</a>
            <a href="/equipe" className="px-2 py-2 text-sm font-semibold text-[#B9C6D3] hover:text-white">Planning SAV</a>
          </div>
          <dialog ref={display} className="m-auto rounded-3xl border-4 border-[#2A3B4D] bg-[#0B1219] p-8 text-center text-white shadow-2xl backdrop:bg-black/85">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#8FA1B3]">Afficheur test · Chambre froide négative</div>
            <div className="my-4 rounded-2xl border border-[#1E3245] bg-black px-10 py-6 font-mono text-[15vw] font-bold leading-none tracking-tight text-[#FF453A] tabular-nums">
              -18<span className="ml-2 text-[6vw] text-[#FF8A80]">°C</span>
            </div>
            <button
              onClick={() => display.current?.close()}
              className="mt-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#142231]"
            >
              Fermer l’afficheur de démonstration
            </button>
          </dialog>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:gap-5">
          {overview.heroes.map((h) => (
            <a href={"/pass/" + h.clientRef + "?tab=" + h.defaultTab + (h.heroNumber === 1 ? "&machine=EQ-156841" : "")} key={h.clientRef} className="flex flex-col items-center gap-2 rounded-3xl bg-white p-3 2xl:gap-3 2xl:p-5 text-center text-[#142231]">
              <div className="text-xs font-semibold uppercase tracking-wide text-[#165A49]">Cas {h.heroNumber} · {plainTag(h.tag)}</div>
              {origin ? (
                <QRCodeSVG value={`${origin}/pass/${h.clientRef}?tab=${h.defaultTab}${h.heroNumber === 1 ? "&machine=EQ-156841" : ""}`} size={220} level="M" className="h-auto w-full max-w-[min(26dvh,220px)]" />
              ) : (
                <div className="aspect-square w-full max-w-[min(26dvh,220px)]" />
              )}
              <div className="text-lg font-bold leading-tight">{displayName(h.name)}</div>
              <div className="text-[13px] leading-snug text-[#4A5866]">{plainHeadline(h)}</div>
            </a>
          ))}
        </div>

        <div className="text-[#142231]">
          <Counters counters={state?.counters} targets={overview.tribunalTargets} big />
        </div>

        <div className="min-h-12 rounded-2xl bg-[#1E3245] px-5 py-3 text-lg" aria-live="polite">
          {last ? (
            <>
              <span className="text-[#B9C6D3]">À l'instant · {displayName(last.clientName)} : </span>
              {last.label}
            </>
          ) : (
            <span className="text-[#B9C6D3]">En attente du premier scan…</span>
          )}
        </div>
      </div>
    </div>
  );
}
