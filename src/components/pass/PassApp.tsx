"use client";

import DemoTabs from "@/components/nav/DemoTabs";
import Logo from "@/components/Logo";
import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Snowflake, UserRound } from "lucide-react";
import type { ClientPassDetail } from "@/lib/types";
import { needsReading } from "@/lib/routine";
import { fetchPass, loadDone, registerFromServer, saveDone, type HaccpEntry } from "./api";
import { displayName, eur } from "./ui";
import TabVisite from "./TabVisite";
import TabMachines from "./TabMachines";
import TabCompte from "./TabCompte";

export type TabKey = "visite" | "machines" | "compte";

const TABS: { key: TabKey; label: string; Icon: typeof Snowflake }[] = [
  { key: "machines", label: "Relevés", Icon: Snowflake },
  { key: "visite", label: "Ma visite", Icon: CalendarDays },
  { key: "compte", label: "Mon compte", Icon: UserRound },
];

export default function PassApp({ clientRef, initialTab }: { clientRef: string; initialTab?: TabKey }) {
  const [client, setClient] = useState<ClientPassDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey | null>(initialTab ?? null);
  const [done, setDone] = useState<Record<string, string>>({});
  const [register, setRegister] = useState<HaccpEntry[]>([]);
  const [tabNonce, setTabNonce] = useState(0);

  useEffect(() => {
    let alive = true;
    setDone(loadDone(clientRef));
    fetchPass(clientRef)
      .then((c) => {
        if (!alive) return;
        setClient(c);
        setRegister(registerFromServer(c)); // registre HACCP partagé (serveur), visible depuis n'importe quel téléphone
        setTab((t) => t ?? (c.machines.some(needsReading) || !c.liveVisits.length ? "machines" : "visite"));
      })
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [clientRef]);

  const awaitingAssignment = client?.liveVisits.some((v) => (v.isFgasViolation && v.replacement) || (v.statut === "en_attente_piece" && v.stockAvailableInternally && !v.pickupRequested));
  useEffect(() => {
    if (!tab) return;
    let active = true;
    const interval = setInterval(() => {
      fetchPass(clientRef).then((next) => {
        if (active) { setClient(next); setRegister(registerFromServer(next)); }
      }).catch(() => { /* Le prochain rafraîchissement retentera la lecture. */ });
    }, awaitingAssignment ? 2500 : 5000);
    return () => { active = false; clearInterval(interval); };
  }, [awaitingAssignment, clientRef, tab]);

  const markDone = useCallback(
    (key: string, value = "1") => {
      setDone((d) => {
        const next = { ...d, [key]: value };
        saveDone(clientRef, next);
        return next;
      });
    },
    [clientRef]
  );

  function selectTab(k: TabKey) {
    setTab(k);
    setTabNonce((n) => n + 1); // revenir à la liste si on re-clique sur l'onglet
    window.scrollTo({ top: 0 });
  }

  if (error) {
    return (
      <Shell>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          <div className="text-lg font-bold">{error === "introuvable" ? "Ce client n'existe pas" : "Connexion impossible"}</div>
          <p className="text-sm text-[#4A5866]">Vérifiez le code ({clientRef}) ou réessayez dans un instant.</p>
          <a href="/" className="font-semibold">Retour à l'accueil</a>
        </div>
      </Shell>
    );
  }

  if (!client || !tab) {
    return (
      <Shell>
        <div className="flex flex-1 items-center justify-center p-8 text-sm text-[#4A5866]">Chargement de votre fiche…</div>
      </Shell>
    );
  }

  const due = client.openInvoices.filter(inv => inv.daysOverdue > 0).sort((a,b) => b.daysOverdue-a.daysOverdue)[0];
  const badge: Partial<Record<TabKey, boolean>> = {
    visite: client.liveVisits.some((v) => v.stockAvailableInternally && v.statut === "en_attente_piece"),
    compte: client.openInvoices.length > 0 || client.contracts.some((c) => c.statut !== "actif"),
  };

  return (
    <Shell>
      <header data-guide="pass-header" className="bg-[#1F3A3D] px-5 pb-4 pt-5 text-white">
        <div className="flex items-center gap-2 text-[13px] font-medium text-[#A9C7C0]"><Logo size={20} /> Froid-Pass · Brévane</div>
        <h1 className="font-display mt-1.5 text-2xl font-bold leading-tight">{displayName(client.name)}</h1>
        {tab !== "machines" && <div className="text-sm text-[#D5DEE7]">{client.address}, {client.city}</div>}
      </header>

      <main data-guide="pass-main" className="flex-1 overflow-y-auto p-4 pb-6 md:pb-6">
        {tab === "visite" && <TabVisite client={client} done={done} markDone={markDone} goMachines={() => selectTab("machines")} />}
        {tab === "machines" && (
          <TabMachines fromLink={tabNonce === 0} key={tabNonce} client={client} done={done} markDone={markDone} register={register} setRegister={setRegister} />
        )}
        {tab === "compte" && <TabCompte onUpdate={patch=>setClient(c=>c && ({...c,...patch}))} onRhythm={rhythm => setClient({ ...client, rhythm })} client={client} done={done} markDone={markDone} />}
      </main>

      <nav className="sticky bottom-0 z-10 grid h-[76px] w-full flex-none grid-cols-3 border-t border-[#D9DFE5] bg-white pb-[env(safe-area-inset-bottom)]">
        {TABS.map(({ key, label, Icon }) => {
          const on = tab === key;
          return (
            <button
              key={key}
              data-guide={`tab-${key}`}
              onClick={() => selectTab(key)}
              aria-current={on ? "page" : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 text-xs ${on ? "font-bold text-[#1F3A3D] before:absolute before:inset-x-6 before:top-0 before:h-[3px] before:rounded-b before:bg-[#62B39B]" : "font-medium text-[#5B6B78]"}`}
            >
              <span className="relative">
                <Icon size={24} aria-hidden="true" />
                {badge[key] && !on && <span className="absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#B4470B]" aria-label="à voir" />}
              </span>
              {key === "compte" && due && !on ? "Facture " + eur(due.montantTtc) : label}
            </button>
          );
        })}
      </nav>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#F0F2F3] md:flex md:flex-col md:items-center md:justify-center md:bg-[#E3E8EA] md:bg-[linear-gradient(rgba(20,34,49,.35),rgba(20,34,49,.35)),url(/bg/commerce.jpg)] md:bg-cover md:bg-center md:px-4 md:py-5">
      <div className="mb-3 hidden w-full max-w-[640px] flex-col items-center gap-2 md:flex">
        <DemoTabs dark={false} />
        <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-xs font-medium text-[#3E4C59]">Vue téléphone · Restaurateur</span>
        <a href="https://commons.wikimedia.org/wiki/File:Kuehlregal_USA.jpg" target="_blank" rel="noreferrer" className="fixed bottom-2 left-3 hidden text-[10px] text-white/80 no-underline md:block">Photo : N-Lange.de, CC BY-SA 4.0</a>
      </div>
      <div data-phone-frame className="mx-auto flex min-h-dvh max-w-[480px] flex-col bg-[#F3F5F7] text-[#142231] shadow-sm md:h-[min(830px,calc(100dvh-72px))] md:min-h-0 md:w-[410px] md:max-w-[410px] md:overflow-hidden md:rounded-[40px] md:border-[10px] md:border-[#16191C] md:shadow-2xl">
        <div className="hidden h-5 flex-none items-center justify-center bg-[#16191C] md:flex" aria-hidden="true">
          <span className="h-1.5 w-20 rounded-full bg-[#33383D]" />
        </div>
        {children}
      </div>
    </div>
  );
}
