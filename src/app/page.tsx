import { redirect } from "next/navigation";

/** La démo tient en 3 écrans : on arrive directement sur le tableau de bord interne. */
export default function HomePage() {
  redirect("/equipe");
}
