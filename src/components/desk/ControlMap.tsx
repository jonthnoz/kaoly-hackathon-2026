"use client";

import { useEffect, useRef } from "react";
import type { LayerGroup, Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";

export type MapIncident = { ref: string; lat: number; lng: number; label: string; urgent: boolean; selected: boolean };
export type MapTech = { id: string; lat: number; lng: number; name: string; eta?: number; dest?: { lat: number; lng: number } };

/** Carte de surveillance (fond sombre) : signalements et techniciens en mouvement. Un clic ouvre le dossier. */
export default function ControlMap({ incidents, techs, onSelect }: { incidents: MapIncident[]; techs: MapTech[]; onSelect: (ref: string) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);
  const fittedCount = useRef(-1);
  const pick = useRef(onSelect);
  pick.current = onSelect;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = await import("leaflet");
      if (cancelled || !el.current) return;
      if (!map.current) {
        map.current = L.map(el.current, { zoomControl: false, attributionControl: true }).setView([46.9, 3.6], 6);
        L.control.zoom({ position: "bottomright" }).addTo(map.current);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "© OpenStreetMap",
        }).addTo(map.current);
        layer.current = L.layerGroup().addTo(map.current);
      }
      const g = layer.current!;
      g.clearLayers();
      for (const i of incidents) {
        const color = i.urgent ? "#C8372D" : "#E07B1A";
        const size = i.selected ? 22 : 16;
        L.marker([i.lat, i.lng], {
          icon: L.divIcon({
            className: "",
            html: `<div class="fp-incident" style="--c:${color};width:${size}px;height:${size}px;border-radius:50%;background:${color};border:3px solid ${i.selected ? "#fff" : "rgba(255,255,255,.55)"}"></div>`,
            iconSize: [size, size],
            iconAnchor: [size / 2, size / 2],
          }),
          zIndexOffset: i.selected ? 500 : 0,
        })
          .bindTooltip(i.label, { direction: "top", offset: [0, -8], className: "fp-tip" })
          .on("click", () => pick.current(i.ref))
          .addTo(g);
      }
      for (const t of techs) {
        if (t.dest) L.polyline([[t.lat, t.lng], [t.dest.lat, t.dest.lng]], { color: "#1F7A63", weight: 2, dashArray: "6 6", opacity: 0.9 }).addTo(g);
        L.marker([t.lat, t.lng], {
          icon: L.divIcon({
            className: "fp-tech-smooth",
            html: '<div class="fp-pulse" style="width:18px;height:18px;border-radius:50%;background:#1F7A63;border:3px solid #fff"></div>',
            iconSize: [18, 18],
            iconAnchor: [9, 9],
          }),
          zIndexOffset: 800,
        })
          .bindTooltip(`${t.name}${t.eta != null ? ` · ${t.eta} min` : ""}`, { permanent: true, direction: "right", offset: [10, 0], className: "fp-tip fp-tip-tech" })
          .addTo(g);
      }
      const pts = [...incidents.map((i) => [i.lat, i.lng] as [number, number]), ...techs.map((t) => [t.lat, t.lng] as [number, number])];
      if (pts.length && pts.length !== fittedCount.current) {
        map.current.fitBounds(L.latLngBounds(pts), { padding: [50, 50], maxZoom: 12 });
        fittedCount.current = pts.length;
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [incidents, techs]);

  useEffect(() => () => {
    map.current?.remove();
    map.current = null;
  }, []);

  return <div ref={el} className="h-full min-h-[320px] w-full" role="region" aria-label="Carte des signalements et des techniciens" />;
}
