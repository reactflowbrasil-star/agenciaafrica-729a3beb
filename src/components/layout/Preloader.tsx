import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

export const PRELOADER_REVEAL_MS = 1000;
export const PRELOADER_EXIT_MS = 420;

type PreloaderProps = {
  onDone?: () => void;
  logoSrc?: string;
};

/** Branded first paint: counts to 100 while the shell hydrates, then lifts away. */
export function Preloader({ onDone, logoSrc = "/africa-logo-mark.png" }: PreloaderProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [progress, setProgress] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [mounted, setMounted] = useState(true);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const duration = reducedMotion ? 240 : PRELOADER_REVEAL_MS;
    let startedAt = -1;
    let raf = 0;
    let exitTimer = 0;

    const finish = () => {
      setProgress(1);
      setLeaving(true);
      exitTimer = window.setTimeout(() => {
        setMounted(false);
        onDoneRef.current?.();
      }, PRELOADER_EXIT_MS);
    };

    const tick = (now: number) => {
      if (startedAt < 0) startedAt = now;
      const elapsed = Math.min(1, (now - startedAt) / duration);
      setProgress(1 - Math.pow(1 - elapsed, 3));
      if (elapsed < 1) raf = requestAnimationFrame(tick);
      else finish();
    };
    raf = requestAnimationFrame(tick);

    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(exitTimer);
      root.style.overflow = previousOverflow;
    };
  }, [reducedMotion]);

  if (!mounted) return null;

  const count = String(Math.round(progress * 100)).padStart(3, "0");

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Carregando o site da Agência AFRICA"
      className={cn(
        "fixed inset-0 z-[120] flex flex-col justify-between bg-[#0a0a0a] px-[var(--gutter)] py-[max(1.5rem,env(safe-area-inset-top))]",
        "transition-[opacity,transform] duration-[420ms] ease-[var(--ease-in-out-quint)]",
        leaving && "pointer-events-none -translate-y-1 opacity-0",
      )}
    >
      <div className="flex items-start justify-between font-display text-[0.6875rem] uppercase tracking-[0.32em] text-white/40">
        <span>Agência AFRICA</span>
        <span>Briefing digital</span>
      </div>

      <div className="flex flex-col items-center gap-6">
        <img
          src={logoSrc}
          alt=""
          aria-hidden="true"
          decoding="async"
          className="africa-logo-in h-[clamp(5rem,11vw,7.5rem)] w-auto"
        />
        <div className="h-px w-[min(46vw,22rem)] overflow-hidden bg-white/10">
          <div
            className="h-full origin-left bg-primary"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
      </div>

      <div className="flex items-end justify-between">
        <span
          aria-hidden="true"
          className="font-display text-[clamp(3rem,9vw,6rem)] leading-none tracking-[-0.04em] text-white tabular-nums"
        >
          {count}
        </span>
        <span className="mb-2 font-display text-[0.6875rem] uppercase tracking-[0.28em] text-white/35">
          Carregando
        </span>
      </div>
    </div>
  );
}
