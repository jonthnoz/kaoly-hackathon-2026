"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ExternalLink } from "lucide-react";
import type { ClientPassDetail } from "@/lib/types";

/** QR de l'écran technicien pour la première visite prévue du client sélectionné. */
export default function TechQr({ clientRef, origin }: { clientRef: string; origin: string }) {
  const [visit, setVisit] = useState<{ planifId: string; tech: string } | null>(null);

  useEffect(() => {
    let alive = true;
    setVisit(null);
    fetch(`/api/pass/${encodeURIComponent(clientRef)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((c: ClientPassDetail | null) => {
        const v = c?.liveVisits[0];
        if (alive && v) setVisit({ planifId: v.planifId, tech: v.technicienNom });
      })
      .catch(() => null);
    return () => {
      alive = false;
    };
  }, [clientRef]);

  if (!visit) return null;
  const path = `/tech/${encodeURIComponent(clientRef)}/${encodeURIComponent(visit.planifId)}`;
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-[#D9DFE5] bg-white p-4">
      <div className="rounded-lg bg-white p-1.5 ring-1 ring-[#D9DFE5]">
        {origin ? <QRCodeSVG value={origin + path} size={96} level="M" /> : <div className="h-24 w-24" />}
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <div className="text-[15px] font-bold">Téléphone du technicien</div>
        <div className="text-[13px] leading-snug text-[#4A5866]">
          Mission {visit.planifId}. Il accepte, part (GPS partagé), arrive, termine : le client suit tout en direct.
        </div>
        <a href={path} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[13px] font-semibold">
          Ouvrir l'écran technicien <ExternalLink size={14} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
