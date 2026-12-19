"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ArrowRight, CircleHelp, MousePointerClick, X } from "lucide-react";
import Mascot from "@/components/Mascot";
import { PHASES, SCREENS, STORY, type StoryStep } from "./tours";

/**
 * Visite guidée de la démo : une seule histoire, de bout en bout, sur les 3 écrans.
 * Met en lumière un élément avec une petite carte. Ne clique jamais à la place du présentateur :
 * aux étapes « À vous », l'élément montré reste cliquable.
 * L'étape en cours est gardée dans sessionStorage pour reprendre après un changement d'écran.
 */
const STEP_KEY = "fp-tour-step";
const SEEN_KEY = "fp-guide-v2:seen";
/** Événement pour lancer la visite depuis n'importe quel bouton : window.dispatchEvent(new CustomEvent(START_EVENT, { detail: 0 })). */
export const START_EVENT = "fp-tour:start";
const PAD = 6;
const GAP = 12;
const MARGIN = 12;
const WAIT_MS = 2500; // temps laissé à l'écran pour charger avant de centrer la carte

type Box = { top: number; left: number; width: number; height: number };

function visible(selector: string): HTMLElement | null {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 ? el : null; // masqué (ex. onglets cachés sur mobile) : ignoré
}

function findTarget(step: StoryStep): HTMLElement | null {
  for (const s of step.target ?? []) {
    const el = visible(s);
    if (el) return el;
  }
  return null;
}

/** L'écran de l'étape est-il celui affiché ? (même chemin, et même onglet si l'adresse en précise un) */
function onScreen(step: StoryStep) {
  const want = new URL(SCREENS[step.screen].href, window.location.origin);
  if (window.location.pathname !== want.pathname) return false;
  const tab = new URLSearchParams(window.location.search).get("tab");
  return !tab || tab === want.searchParams.get("tab");
}

const store = {
  get(): number | null {
    try {
      const v = sessionStorage.getItem(STEP_KEY);
      const n = v === null ? NaN : Number(v);
      return Number.isInteger(n) && n >= 0 && n < STORY.length ? n : null;
    } catch {
      return null;
    }
  },
  set(n: number | null) {
    try {
      if (n === null) sessionStorage.removeItem(STEP_KEY);
      else sessionStorage.setItem(STEP_KEY, String(n));
    } catch {
      /* ignoré */
    }
  },
};

export default function Guide({ autoStart = false, button = true }: { autoStart?: boolean; button?: boolean }) {
  const [index, setIndex] = useState<number | null>(null);
  const [here, setHere] = useState(true);
  const [box, setBox] = useState<Box | null>(null);
  const [card, setCard] = useState<{ top: number; left: number; width: number; compact: boolean } | null>(null);
  const [reduced, setReduced] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const textId = useId();

  /** Aller à l'étape i : sur cet écran, ou en chargeant le bon écran (la visite reprend à l'arrivée). */
  const go = useCallback((i: number) => {
    if (i < 0 || i >= STORY.length) return;
    store.set(i);
    if (onScreen(STORY[i])) {
      setBox(null);
      setCard(null);
      setIndex(i);
    } else {
      window.location.assign(SCREENS[STORY[i].screen].href);
    }
  }, []);

  const quit = useCallback(() => {
    store.set(null);
    setIndex(null);
    setBox(null);
    setCard(null);
    setTimeout(() => openerRef.current?.focus({ preventScroll: true }), 0);
  }, []);

  // Démarrage : reprise après changement d'écran, sinon lancement automatique à la toute première visite.
  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const saved = store.get();
    if (saved !== null) {
      setIndex(saved);
      return;
    }
    if (!autoStart) return;
    try {
      if (localStorage.getItem(SEEN_KEY)) return;
      localStorage.setItem(SEEN_KEY, "1");
    } catch {
      return;
    }
    store.set(0);
    setIndex(0);
  }, [autoStart]);

  // Lancement depuis un bouton de la page (ex. « Visite guidée » dans l'en-tête du tableau de bord).
  useEffect(() => {
    const onStart = (e: Event) => go(typeof (e as CustomEvent).detail === "number" ? (e as CustomEvent).detail : 0);
    window.addEventListener(START_EVENT, onStart);
    return () => window.removeEventListener(START_EVENT, onStart);
  }, [go]);

  // Suivi de l'étape : défilement jusqu'à l'élément, position du spot et de la carte, passage automatique.
  useEffect(() => {
    if (index === null) return;
    const step = STORY[index];
    const isHere = onScreen(step);
    setHere(isHere);
    const started = Date.now();
    let raf = 0;
    let last = "";
    let scrolled = false;
    let focused = false;
    // Déjà affiché au début de l'étape (ex. retour en arrière, dossier encore ouvert) : pas de passage automatique.
    let advanced = !!step.advanceWhen && !!visible(step.advanceWhen);

    const tick = () => {
      const el = isHere ? findTarget(step) : null;
      if (el && !scrolled) {
        scrolled = true;
        el.scrollIntoView({ block: "center", inline: "nearest", behavior: reduced ? "auto" : "smooth" });
      }
      // Le présentateur a fait l'action : on enchaîne.
      if (isHere && step.advanceWhen && !advanced && visible(step.advanceWhen) && STORY[index + 1]?.screen === step.screen) {
        advanced = true;
        go(index + 1);
        return;
      }
      const waiting = isHere && !!step.target?.length && !el && Date.now() - started < WAIT_MS;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const cw = Math.min(360, vw - MARGIN * 2);
      const ch = cardRef.current?.offsetHeight ?? 200;
      let b: Box | null = null;
      let top: number;
      let left: number;
      if (el) {
        const r = el.getBoundingClientRect();
        const t = Math.max(r.top - PAD, 4);
        const bt = Math.min(r.bottom + PAD, vh - 4);
        const l = Math.max(r.left - PAD, 4);
        const rt = Math.min(r.right + PAD, vw - 4);
        b = { top: t, left: l, width: Math.max(rt - l, 0), height: Math.max(bt - t, 0) };
        if (b.top + b.height + GAP + ch <= vh - MARGIN) top = b.top + b.height + GAP;
        else if (b.top - GAP - ch >= MARGIN) top = b.top - GAP - ch;
        else top = vh - ch - MARGIN; // pas de place autour : en bas de l'écran
        left = Math.min(Math.max(r.left + r.width / 2 - cw / 2, MARGIN), vw - cw - MARGIN);
      } else {
        top = (vh - ch) / 2;
        left = (vw - cw) / 2;
      }
      // Sur ordinateur, la bulle se met à côté du téléphone (jamais dessus) ou à côté d'une grande zone.
      const phone = vw >= 768 ? document.querySelector<HTMLElement>('[data-guide="drawer"], [data-guide="direction-panel"], [data-phone-frame]') : null;
      const side = phone?.getBoundingClientRect() ?? (el && b && (b.height > vh * 0.45 || b.left + b.width + GAP * 2 + cw <= vw - MARGIN) ? b : null);
      if (side && (side.left + side.width + GAP * 2 + cw <= vw - MARGIN || side.left - GAP * 2 - cw >= MARGIN)) {
        const anchorY = el ? (() => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; })() : side.top + side.height / 3;
        const right = side.left + side.width + GAP * 2;
        const leftSide = side.left - GAP * 2 - cw;
        if (right + cw <= vw - MARGIN) left = right;
        else left = leftSide;
        top = Math.min(Math.max(anchorY - ch / 2, MARGIN), vh - ch - MARGIN);
      }
      // Sur téléphone, laisser libres le champ, le signe et la validation.
      const compact = step.screen === "releves" && el?.dataset.guide === "save-reading" && vw < 1200;
      if (compact) top = MARGIN;
      const next = waiting ? null : { top: Math.max(top, MARGIN), left, width: cw, compact };
      const key = JSON.stringify([compact, b, next && [Math.round(next.top), Math.round(next.left), cw]]);
      if (key !== last) {
        last = key;
        setBox(waiting ? null : b);
        setCard(next);
      }
      if (next && !focused) {
        focused = true;
        setTimeout(() => cardRef.current?.focus({ preventScroll: true }), 0);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [index, reduced, go]);

  // Clavier : Échap quitte, flèches pour naviguer.
  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        quit();
      } else if (!typing && e.key === "ArrowRight") go(index + 1);
      else if (!typing && e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [index, go, quit]);

  /** Bouton « Guide » des téléphones : reprend l'histoire à la première étape de cet écran. */
  function startHere() {
    const i = STORY.findIndex((s) => onScreen(s));
    go(i >= 0 ? i : 0);
  }

  const step = index === null ? null : STORY[index];
  const nextStep = index === null ? undefined : STORY[index + 1];
  const motion = reduced ? "" : "transition-all duration-200 ease-out";
  const btn = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold";
  const act = !!step?.act && here;
  const changesScreen = !!nextStep && step && SCREENS[nextStep.screen].href !== SCREENS[step.screen].href;

  return (
    <>
      {index === null && button && (
        <button
          ref={openerRef}
          type="button"
          onClick={startHere}
          aria-label="Lancer la visite guidée"
          className="fixed right-3 top-3 z-[1500] flex h-10 items-center gap-1.5 rounded-full border border-[#D6DBDE] bg-white/95 px-3 text-[13px] font-semibold text-[#1D2B36] shadow-[0_2px_8px_rgba(16,24,32,0.12)] backdrop-blur hover:border-[#1F7A63] hover:text-[#165A49]"
        >
          <CircleHelp size={17} aria-hidden="true" className="text-[#1F7A63]" /> Guide
        </button>
      )}

      {step && (
        <div className="pointer-events-none fixed inset-0 z-[2000]">
          {/* Aux étapes d'explication, le fond bloque les clics ; aux étapes « À vous », la page reste cliquable. */}
          {!act && <div className={`pointer-events-auto absolute inset-0 ${box ? "" : "bg-[rgba(16,28,36,0.45)]"}`} aria-hidden="true" />}
          {box && (
            <div
              aria-hidden="true"
              className={`absolute rounded-xl ${motion}`}
              style={{ ...box, boxShadow: `0 0 0 3px #1F7A63, 0 0 0 9999px rgba(16,28,36,${act ? 0.3 : 0.45})` }}
            />
          )}

          <div
            ref={cardRef}
            role="dialog"
            aria-modal={act ? "false" : "true"}
            aria-labelledby={titleId}
            aria-describedby={card?.compact ? undefined : textId}
            tabIndex={-1}
            className={`pointer-events-auto absolute flex max-h-[calc(100dvh-24px)] flex-col gap-2.5 overflow-y-auto rounded-xl border border-[#D6DBDE] bg-white p-4 text-[#1D2B36] shadow-[0_12px_32px_rgba(16,24,32,0.22)] outline-none ${motion}`}
            style={card ? { top: card.top, left: card.left, width: card.width } : { top: 0, left: 0, width: 340, visibility: "hidden" }}
          >
            {card?.compact ? <h2 id={titleId} className="text-sm font-bold">Vérifiez la valeur, puis enregistrez.</h2> : <>
            <div className="flex items-start gap-2.5">
              <Mascot size={52} mood={step.mood} className="flex-none" />
              <div className="min-w-0 flex-1 text-[11px] font-semibold leading-tight text-[#5B6B78]">
                <div>Étape {index! + 1}/{STORY.length}</div>
                <div className="text-[12px] text-[#165A49]">Phase {step.phase} : {PHASES[step.phase - 1]}</div>
              </div>
              <button type="button" onClick={quit} className="-mr-1 -mt-1 inline-flex min-h-10 flex-none items-center gap-1 rounded-lg px-2 text-[13px] font-medium text-[#5B6B78] hover:bg-[#F0F2F3] hover:text-[#1D2B36]">
                Quitter <X size={15} aria-hidden="true" />
              </button>
            </div>
            <h2 id={titleId} className="font-display text-[18px] font-bold leading-snug">{step.title}</h2>
            <p id={textId} className="text-[14px] leading-relaxed text-[#5B6B78]">
              {here ? step.text : `Cette étape se passe sur l'écran ${SCREENS[step.screen].label}.`}
            </p>
            {here && !nextStep && (
              <div className="grid gap-2 text-sm font-semibold">
                <a onClick={quit} className="rounded-lg bg-[#1F7A63] p-3 !text-white" href="/pass/CLI-12939?tab=compte">Froid-as-a-Service · 253 €/an de gain estimé →</a>
                <a onClick={quit} className="rounded-lg bg-[#E2F2EC] p-3 text-[#165A49]" href="/pass/CLI-14483?tab=compte">Régler 180,73 € · simulation →</a>
                <a onClick={quit} className="rounded-lg bg-[#E2F2EC] p-3 text-[#165A49]" href="/stage">Scène · 4 QR codes et thermomètre →</a>
              </div>
            )}
            {act && (
              <div className="flex items-center gap-2 rounded-lg bg-[#E2F2EC] px-2.5 py-1.5 text-[12px] font-semibold text-[#165A49]">
                <MousePointerClick size={15} aria-hidden="true" /> À vous de jouer
              </div>
            )}
            <div className="flex gap-1" aria-hidden="true">
              {PHASES.map((p, i) => (
                <span key={p} className={`h-1 flex-1 rounded-full ${i < step.phase ? "bg-[#1F7A63]" : "bg-[#E1E6E9]"}`} />
              ))}
            </div>
            </>}
            <div className="mt-0.5 flex items-center justify-between gap-2">
              <button type="button" onClick={() => go(index! - 1)} disabled={index === 0} className={`${btn} text-[#1D2B36] hover:bg-[#F0F2F3] disabled:invisible`}>
                Précédent
              </button>
              {!here ? (
                <button type="button" onClick={() => window.location.assign(SCREENS[step.screen].href)} className={`${btn} bg-[#1F7A63] text-white hover:bg-[#165A49]`}>
                  Aller à l'écran {SCREENS[step.screen].label} <ArrowRight size={15} aria-hidden="true" />
                </button>
              ) : nextStep ? (
                <button type="button" onClick={() => go(index! + 1)} className={`${btn} bg-[#1F7A63] text-white hover:bg-[#165A49]`}>
                  {changesScreen ? `Suivant · ${SCREENS[nextStep.screen].label}` : "Suivant"} <ArrowRight size={15} aria-hidden="true" />
                </button>
              ) : (
                <button type="button" onClick={quit} className={`${btn} bg-[#1F7A63] text-white hover:bg-[#165A49]`}>
                  Terminer
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
