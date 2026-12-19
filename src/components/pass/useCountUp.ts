"use client";
import { useEffect, useRef, useState } from "react";

/** Fait monter un nombre en douceur vers sa nouvelle valeur ; `bumped` passe à vrai pendant l'animation. */
export function useCountUp(target: number, ms = 900) {
  const [value, setValue] = useState(target);
  const [bumped, setBumped] = useState(0);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current;
    if (start === target) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      from.current = target; setValue(target); return;
    }
    setBumped((b) => b + 1);
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      const eased = 1 - Math.pow(1 - k, 3);
      setValue(start + (target - start) * eased);
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); from.current = target; };
  }, [target, ms]);
  return { value, bumped };
}
