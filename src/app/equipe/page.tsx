import { getOverview } from "@/lib/data";
import { pool } from "@/lib/portfolio";
import Dashboard from "@/components/desk/Dashboard";
import Guide from "@/components/guide/Guide";

/** Tableau de bord interne de l'agence (en direct via /api), avec le volet Direction. */
export default function EquipePage() {
  return (
    <>
      <Dashboard overview={getOverview()} pool={pool} />
      <Guide autoStart button={false} />
    </>
  );
}
