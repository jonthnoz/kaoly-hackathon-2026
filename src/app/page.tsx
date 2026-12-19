import { getOverview } from "@/lib/data";
import Home from "@/components/desk/Home";

/** Accueil : l'idée en une phrase et les 4 espaces (équipe, techniciens, client, technicien). */
export default function HomePage() {
  return <Home overview={getOverview()} />;
}
