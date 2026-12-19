import { getOverview } from "@/lib/data";
import Desk from "@/components/desk/Desk";

/**
 * Vue équipe / jury : recherche, 4 cas héros, téléphone client en direct, QR,
 * brief technicien et 3 compteurs tribunal (lus depuis l'état partagé).
 * overview.json est lu au build (page statique) ; tout le reste est en direct via /api.
 */
export default function EquipePage() {
  return <Desk overview={getOverview()} />;
}
