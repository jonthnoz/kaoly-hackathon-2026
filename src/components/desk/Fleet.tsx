"use client";

import { useEffect, useRef, useState } from "react";
import type { LayerGroup, Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import { ExternalLink } from "lucide-react";
import type { FleetItem, TripStep } from "@/lib/types";
import { displayName } from "@/components/pass/ui";

const STATUS: Record<TripStep | "none", { label: string; cls: string }> = {
  none: { label: "Prévu", cls: "bg-[#E7EBEF] text-[#3E4C59]" },
  accepted: { label: "Acceptée", cls: "bg-[#E2F2EC] text-[#165A49]" },
  part_ready: { label: "Pièce chargée", cls: "bg-[#E2F2EC] text-[#165A49]" },
  en_route: { label: "En route", cls: "bg-[#1F7A63] text-white" },
  on_site: { label: "Sur place", cls: "bg-[#FFF1E6] text-[#9A3A08]" },
  done: { label: "Terminée", cls: "bg-[#E7F5EC] text-[#11592F]" },
};

const stepOf = (i: FleetItem): TripStep | "none" =>
  (["done", "on_site", "en_route", "part_ready", "accepted"] as TripStep[]).find((s) => i.trip.steps[s]) ?? "none";

function ago(iso?: string) {
  if (!iso) return "";
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  return s < 60 ? `il y a ${s} s` : `il y a ${Math.round(s / 60)} min`;
}

/** Vue équipe : tous les techniciens en mission, sur une carte et dans une liste (actualisé toutes les 4 s). */
export default function Fleet({ compact = false }: { compact?: boolean } = {}) {
  const [items, setItems] = useState<FleetItem[]>([]);
  const [, setNow] = useState(0);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/trip?all=1", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((r) => alive && r && setItems(r.items))
        .catch(() => null);
    load();
    const id = setInterval(() => {
      load();
      setNow(Date.now());
    }, 4000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  const live = items.filter((i) => stepOf(i) !== "done").length;

  return (
    <section className={compact ? "" : "rounded-2xl border border-[#D9DFE5] bg-white p-5"}>
      <div className={`flex flex-wrap items-baseline justify-between gap-2 ${compact ? "hidden" : ""}`}>
        <h2 className="text-[17px] font-bold">Suivi des techniciens</h2>
        <span className="text-[13px] text-[#4A5866]">
          {live} mission{live > 1 ? "s" : ""} en cours · positions GPS partagées par les téléphones des techniciens
        </span>
      </div>
      {items.length === 0 ? (
        <p className={`${compact ? "" : "mt-2"} text-sm text-[#4A5866]`}>
          {compact ? "Personne en route pour l'instant. Dès qu'un technicien accepte sa mission, il apparaît ici sur la carte." : <>Aucune mission démarrée. Ouvrez l'onglet <a href="/tech/CLI-15663/PLAN-2026-0007">Technicien</a> et appuyez sur « J'accepte la mission ».</>}
        </p>
      ) : (
        <div className={`mt-3 grid gap-4 ${compact ? "" : "lg:grid-cols-[1.2fr_1fr]"}`}>
          <FleetMap items={items} />
          <ul className="flex flex-col divide-y divide-[#E7EBEF]">
            {items.map((i) => {
              const st = STATUS[stepOf(i)];
              const techPath = `/tech/${encodeURIComponent(i.trip.clientRef)}/${encodeURIComponent(i.trip.planifId)}`;
              return (
                <li key={i.trip.planifId} className="flex flex-col gap-1 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[15px] font-semibold">{i.trip.technicienNom}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}>{st.label}</span>
                    {i.eta && <span className="ml-auto text-sm font-bold text-[#1F7A63]">{i.eta.minutes} min</span>}
                  </div>
                  <div className="text-[13px] text-[#3E4C59]">
                    {displayName(i.clientName)}, {i.city} · {i.machine}
                  </div>
                  <div className="flex flex-wrap gap-x-3 text-xs text-[#4A5866]">
                    <span>{i.trip.planifId}</span>
                    {i.trip.position && stepOf(i) === "en_route" && <span>GPS {ago(i.trip.position.at)}</span>}
                    {i.trip.clientOk === true && <span className="font-semibold text-[#11592F]">Client : tout fonctionne</span>}
                    {i.trip.clientOk === false && <span className="font-semibold text-[#9A3A08]">Client : problème persistant</span>}
                    <a href={techPath} target="_blank" rel="noreferrer" className="flex items-center gap-0.5 font-semibold">
                      écran technicien <ExternalLink size={11} aria-hidden="true" />
                    </a>
                    <a href={`/pass/${encodeURIComponent(i.trip.clientRef)}?tab=visite`} target="_blank" rel="noreferrer" className="flex items-center gap-0.5 font-semibold">
                      écran client <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

function FleetMap({ items }: { items: FleetItem[] }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);
  const key = items.map((i) => `${i.trip.planifId}:${i.trip.position?.at ?? ""}:${stepOf(i)}`).join("|");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = await import("leaflet");
      if (cancelled || !el.current) return;
      if (!map.current) {
        map.current = L.map(el.current, { zoomControl: true });
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map.current);
        layer.current = L.layerGroup().addTo(map.current);
        map.current.setView([48.86, 2.35], 10);
      }
      layer.current!.clearLayers();
      const pts: [number, number][] = [];
      for (const i of items) {
        if (i.destination) {
          pts.push([i.destination.lat, i.destination.lng]);
          L.marker([i.destination.lat, i.destination.lng], {
            icon: L.divIcon({ className: "", html: '<div style="width:16px;height:16px;border-radius:4px;background:#146C3A;border:3px solid #fff;box-shadow:0 0 0 1px #146C3A"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }),
          })
            .bindTooltip(displayName(i.clientName))
            .addTo(layer.current!);
        }
        if (i.trip.position && stepOf(i) === "en_route") {
          const p: [number, number] = [i.trip.position.lat, i.trip.position.lng];
          pts.push(p);
          L.marker(p, {
            icon: L.divIcon({ className: "", html: '<div class="fp-pulse" style="width:20px;height:20px;border-radius:50%;background:#1F7A63;border:4px solid #fff"></div>', iconSize: [20, 20], iconAnchor: [10, 10] }),
          })
            .bindTooltip(`${i.trip.technicienNom}${i.eta ? ` · ${i.eta.minutes} min` : ""}`, { permanent: true, direction: "top", offset: [0, -10] })
            .addTo(layer.current!);
          if (i.destination) L.polyline([p, [i.destination.lat, i.destination.lng]], { color: "#1F7A63", weight: 2, dashArray: "6 6" }).addTo(layer.current!);
        }
      }
      if (pts.length) map.current.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 14 });
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => () => {
    map.current?.remove();
    map.current = null;
  }, []);

  return <div ref={el} className="h-72 w-full overflow-hidden rounded-xl border border-[#D9DFE5]" role="img" aria-label="Carte des techniciens en mission" />;
}
