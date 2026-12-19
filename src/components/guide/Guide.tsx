"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ArrowRight, CircleHelp, X } from "lucide-react";
import { TOURS, type Tour, type TourName } from "./tours";

/**
 * Visite guidée : met en lumière un élément de l'écran avec une petite carte d'explication.
 * S'ouvre seule à la première visite de chaque écran ; le bouton « Guide » la relance à tout moment.
 */
const KEY = (tour: string) => `fp-guide-v1:${tour}`;
const PAD = 6;
const GAP = 12;
const MARGIN = 12;

type Box = { top: number; left: number; width: number; height: number };

function findTarget(selector?: string): HTMLElement | null {
  if (!selector) return null;
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 ? el : null; // élément masqué (ex. onglets cachés sur mobile) : carte centrée
}

function seen(tour: string) {
  try {
    return localStorage.getItem(KEY(tour)) === "1";
  } catch {
    return true; // stockage indisponible : on n'impose pas le guide
  }
}

function markSeen(tour: string) {
  try {
    localStorage.setItem(KEY(tour), "1");
  } catch {
    /* ignoré */
  }
}

export default function Guide({ tour, corner = "top-right" }: { tour: TourName; corner?: "top-right" | "bottom-left" }) {
  const { steps, readyOn, next }: Tour = TOURS[tour];
  const [index, setIndex] = useState<number | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [card, setCard] = useState<{ top: number; left: number; width: number } | null>(null);
  const [reduced, setReduced] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const textId = useId();

  const close = useCallback(() => {
    markSeen(tour);
    setIndex(null);
    setBox(null);
    setCard(null);
    openerRef.current?.focus({ preventScroll: true });
  }, [tour]);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  // Première visite : on attend que l'écran ait fini de charger, puis on lance le guide.
  useEffect(() => {
    if (seen(tour)) return;
    let tries = 0;
    const id = setInterval(() => {
      tries++;
      if (document.querySelector(readyOn) || tries > 40) {
        clearInterval(id);
        setIndex(0);
      }
    }, 250);
    return () => clearInterval(id);
  }, [tour, readyOn]);

  const step = index === null ? null : steps[index];

  // À chaque étape : faire défiler jusqu'à l'élément, puis suivre sa position (défilement, redimensionnement, contenu en direct).
  useEffect(() => {
    if (index === null) return;
    const target = findTarget(steps[index].target);
    target?.scrollIntoView({ block: "center", inline: "nearest", behavior: reduced ? "auto" : "smooth" });

    let raf = 0;
    let last = "";
    let focused = false;
    const tick = () => {
      const el = findTarget(steps[index].target);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const cw = Math.min(340, vw - MARGIN * 2);
      const ch = cardRef.current?.offsetHeight ?? 180;
      let b: Box | null = null;
      let top: number;
      let left: number;
      if (el) {
        const r = el.getBoundingClientRect();
        // Spot limité à l'écran visible (les grands blocs dépassent parfois).
        const t = Math.max(r.top - PAD, 4);
        const bt = Math.min(r.bottom + PAD, vh - 4);
        const l = Math.max(r.left - PAD, 4);
        const rt = Math.min(r.right + PAD, vw - 4);
        b = { top: t, left: l, width: Math.max(rt - l, 0), height: Math.max(bt - t, 0) };
        if (b.top + b.height + GAP + ch <= vh - MARGIN) top = b.top + b.height + GAP;
        else if (b.top - GAP - ch >= MARGIN) top = b.top - GAP - ch;
        else top = vh - ch - MARGIN; // pas de place autour : en bas de l'écran, par-dessus
        left = Math.min(Math.max(r.left + r.width / 2 - cw / 2, MARGIN), vw - cw - MARGIN);
      } else {
        top = Math.max((vh - ch) / 2, MARGIN);
        left = (vw - cw) / 2;
      }
      const key = JSON.stringify([b, Math.round(top), Math.round(left), cw]);
      if (key !== last) {
        last = key;
        setBox(b);
        setCard({ top: Math.max(top, MARGIN), left, width: cw });
      }
      if (!focused) {
        focused = true;
        setTimeout(() => cardRef.current?.focus({ preventScroll: true }), 0); // carte visible : on y place le focus
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [index, steps, reduced]);

  // Clavier : Échap ferme, flèches pour naviguer, Tab reste dans la carte.
  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        close();
      } else if (e.key === "ArrowRight" && index < steps.length - 1) setIndex(index + 1);
      else if (e.key === "ArrowLeft" && index > 0) setIndex(index - 1);
      else if (e.key === "Tab" && cardRef.current) {
        const items = [...cardRef.current.querySelectorAll<HTMLElement>("button, a[href]")];
        if (!items.length) return;
        const first = items[0];
        const lastItem = items[items.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || active === cardRef.current)) {
          e.preventDefault();
          lastItem.focus();
        } else if (!e.shiftKey && active === lastItem) {
          e.preventDefault();
          first.focus();
        } else if (!cardRef.current.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [index, steps.length, close]);

  const isLast = index !== null && index === steps.length - 1;
  const motion = reduced ? "" : "transition-all duration-200 ease-out";
  const btn = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold";

  return (
    <>
      {index === null && (
        <button
          ref={openerRef}
          type="button"
          onClick={() => setIndex(0)}
          aria-label="Ouvrir le guide de cet écran"
          className={`fixed z-[1500] flex h-10 items-center gap-1.5 rounded-full border border-[#D6DBDE] bg-white/95 px-3 text-[13px] font-semibold text-[#1D2B36] shadow-[0_2px_8px_rgba(16,24,32,0.12)] backdrop-blur hover:border-[#1F7A63] hover:text-[#165A49] ${
            corner === "top-right" ? "right-3 top-3" : "bottom-3 left-3"
          }`}
        >
          <CircleHelp size={17} aria-hidden="true" className="text-[#1F7A63]" /> Guide
        </button>
      )}

      {step && (
        <div className="fixed inset-0 z-[2000]">
          {/* Fond : bloque les clics pendant le guide ; s'assombrit autour de l'élément montré. */}
          <div className={`absolute inset-0 ${box ? "" : "bg-[rgba(16,28,36,0.5)]"}`} aria-hidden="true" />
          {box && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute rounded-xl ${motion}`}
              style={{ ...box, boxShadow: "0 0 0 3px #1F7A63, 0 0 0 9999px rgba(16,28,36,0.5)" }}
            />
          )}

          <div
            ref={cardRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={textId}
            tabIndex={-1}
            className={`absolute flex flex-col gap-2.5 rounded-xl border border-[#D6DBDE] bg-white p-4 text-[#1D2B36] shadow-[0_12px_32px_rgba(16,24,32,0.22)] outline-none ${motion}`}
            style={card ? { top: card.top, left: card.left, width: card.width } : { top: "50%", left: "50%", width: 320, transform: "translate(-50%, -50%)", visibility: "hidden" }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-[#E2F2EC] px-2 py-0.5 text-[11px] font-semibold text-[#165A49]">
                Guide · {index! + 1}/{steps.length}
              </span>
              <button type="button" onClick={close} className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-[13px] font-medium text-[#5B6B78] hover:bg-[#F0F2F3] hover:text-[#1D2B36]">
                {isLast ? "Terminer" : "Passer"} <X size={15} aria-hidden="true" />
              </button>
            </div>
            <h2 id={titleId} className="font-display text-[18px] font-bold leading-snug">{step.title}</h2>
            <p id={textId} className="text-[14px] leading-relaxed text-[#5B6B78]">{step.text}</p>
            <div className="flex gap-1" aria-hidden="true">
              {steps.map((_, i) => (
                <span key={i} className={`h-1 flex-1 rounded-full ${i <= index! ? "bg-[#1F7A63]" : "bg-[#E1E6E9]"}`} />
              ))}
            </div>
            <div className="mt-0.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setIndex(index! - 1)}
                disabled={index === 0}
                className={`${btn} text-[#1D2B36] hover:bg-[#F0F2F3] disabled:invisible`}
              >
                Précédent
              </button>
              {isLast && next ? (
                <a href={next.href} onClick={() => markSeen(tour)} className={`${btn} bg-[#1F7A63] text-white no-underline hover:bg-[#165A49]`}>
                  {next.label} <ArrowRight size={15} aria-hidden="true" />
                </a>
              ) : isLast ? (
                <button type="button" onClick={close} className={`${btn} bg-[#1F7A63] text-white hover:bg-[#165A49]`}>
                  Terminer
                </button>
              ) : (
                <button type="button" onClick={() => setIndex(index! + 1)} className={`${btn} bg-[#1F7A63] text-white hover:bg-[#165A49]`}>
                  Suivant <ArrowRight size={15} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
