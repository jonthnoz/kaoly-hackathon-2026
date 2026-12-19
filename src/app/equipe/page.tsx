import { getOverview } from "@/lib/data";
import Dashboard from "@/components/desk/Dashboard";
import Guide from "@/components/guide/Guide";

/** Tableau de bord interne de l'agence : signalements · dossier client · techniciens (en direct via /api). */
export default function EquipePage() {
  return (
    <>
      <Dashboard overview={getOverview()} />
      <Guide tour="dashboard" corner="bottom-left" />
    </>
  );
}
