import { getOverview } from "@/lib/data";
import Dashboard from "@/components/desk/Dashboard";

/** Tableau de bord interne de l'agence : signalements · dossier client · techniciens (en direct via /api). */
export default function EquipePage() {
  return <Dashboard overview={getOverview()} />;
}
