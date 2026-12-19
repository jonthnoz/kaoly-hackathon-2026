import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Froid-Pass — Brévane",
    short_name: "Froid-Pass",
    description: "Le carnet de vos frigos : relevé de température en 10 secondes, suivi de visite, contrat et factures.",
    start_url: "/",
    display: "standalone",
    background_color: "#F0F2F3",
    theme_color: "#1F3A3D",
    lang: "fr",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
