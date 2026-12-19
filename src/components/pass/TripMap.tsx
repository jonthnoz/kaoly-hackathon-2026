"use client";

import { useEffect, useRef } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";

type Point = { lat: number; lng: number };

/** Carte OpenStreetMap : position réelle du technicien (bleu) et adresse du client (maison). */
export default function TripMap({ tech, home }: { tech: Point; home: Point & { label?: string } }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const techMarker = useRef<Marker | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = await import("leaflet");
      if (cancelled || !el.current) return;
      if (!map.current) {
        map.current = L.map(el.current, { zoomControl: false, attributionControl: true });
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "© OpenStreetMap",
        }).addTo(map.current);
        L.marker([home.lat, home.lng], {
          icon: L.divIcon({ className: "", html: '<div style="width:24px;height:24px;border-radius:6px;background:#146C3A;border:3px solid #fff;box-shadow:0 0 0 2px #146C3A"></div>', iconSize: [24, 24], iconAnchor: [12, 12] }),
        }).addTo(map.current);
        techMarker.current = L.marker([tech.lat, tech.lng], {
          icon: L.divIcon({
            className: "",
            html: '<div style="width:22px;height:22px;border-radius:50%;background:#0A58A8;border:4px solid #fff;box-shadow:0 0 0 2px #0A58A8"></div>',
            iconSize: [22, 22],
            iconAnchor: [11, 11],
          }),
        }).addTo(map.current);
      } else {
        techMarker.current?.setLatLng([tech.lat, tech.lng]);
      }
      map.current.fitBounds(L.latLngBounds([tech.lat, tech.lng], [home.lat, home.lng]), { padding: [36, 36], maxZoom: 15 });
    })();
    return () => {
      cancelled = true;
    };
  }, [tech.lat, tech.lng, home.lat, home.lng]);

  useEffect(() => () => {
    map.current?.remove();
    map.current = null;
  }, []);

  return <div ref={el} className="h-56 w-full overflow-hidden rounded-xl border border-[#D9DFE5]" role="img" aria-label="Carte du trajet du technicien" />;
}
