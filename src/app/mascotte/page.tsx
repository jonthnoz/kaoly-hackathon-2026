import Mascot, { type MascotMood } from "@/components/Mascot";
import DemoTabs from "@/components/nav/DemoTabs";

const MOODS: [MascotMood, string, string][] = [
  ["idle", "Accueil", "« Bienvenue sur Froid-Pass »"],
  ["thinking", "Réfléchit", "pendant que l'IA lit la photo"],
  ["live", "En direct", "le technicien est en route"],
  ["done", "Content", "réparé, le client confirme"],
  ["alert", "Alerte", "le problème de départ"],
];

export const metadata = { title: "Glaçon · la mascotte Froid-Pass" };

export default function MascottePage() {
  return (
    <main className="min-h-dvh bg-[#F0F2F3] px-6 py-8 text-[#1D2B36]">
      <div className="mx-auto flex max-w-[1100px] flex-col gap-6">
        <DemoTabs dark={false} />
        <div>
          <h1 className="font-display text-3xl font-bold">« Glaçon », le guide Froid-Pass</h1>
          <p className="text-[#5B6B78]">Un petit glaçon technicien aux couleurs de la marque. Une humeur par moment de la démo.</p>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {MOODS.map(([m, t, d]) => (
            <div key={m} className="flex flex-col items-center rounded-xl border border-[#D6DBDE] bg-white p-4 text-center shadow-sm">
              <Mascot mood={m} size={120} />
              <div className="mt-2 font-semibold">{t}</div>
              <div className="text-xs text-[#5B6B78]">{d}</div>
            </div>
          ))}
        </div>
        <div className="flex max-w-[460px] items-start gap-3 rounded-xl border border-[#D6DBDE] bg-white p-4 shadow-lg">
          <Mascot mood="live" size={64} />
          <div>
            <div className="text-xs font-semibold text-[#5B6B78]">Étape 8/14 · Phase 5 : le client suit en direct</div>
            <div className="font-display text-[17px] font-bold">Le technicien arrive</div>
            <p className="text-[13px] text-[#3E4C59]">Maxime est en route, arrivée dans 12 min. Le restaurateur le suit comme une livraison.</p>
            <span className="mt-2 inline-block rounded-lg bg-[#1F7A63] px-3.5 py-2 text-[13px] font-semibold text-white">Suivant →</span>
          </div>
        </div>
      </div>
    </main>
  );
}
