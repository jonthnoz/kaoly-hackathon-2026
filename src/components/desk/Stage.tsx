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
          <button className="rounded-full bg-white px-4 py-2 font-semibold text-[#142231]" onClick={() => display.current?.showModal()}>Afficher un thermomètre test</button>
          <dialog ref={display} className="m-auto rounded-3xl p-8 text-center backdrop:bg-black/80">
            <div className="p-8 font-mono text-[16vw] leading-tight">-18</div>
            <button onClick={() => display.current?.close()}>Fermer l’afficheur de démonstration</button>
          </dialog>
          <a href="/equipe" className="text-sm font-semibold text-[#B9C6D3]">← Vue équipe</a>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:gap-5">
          {overview.heroes.map((h) => (
            <a href={"/pass/" + h.clientRef + "?tab=" + h.defaultTab + (h.heroNumber === 1 ? "&machine=EQ-156841" : "")} key={h.clientRef} className="flex flex-col items-center gap-2 rounded-3xl bg-white p-3 2xl:gap-3 2xl:p-5 text-center text-[#142231]">
              <div className="text-xs font-semibold uppercase tracking-wide text-[#08467F]">Cas {h.heroNumber} · {plainTag(h.tag)}</div>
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
