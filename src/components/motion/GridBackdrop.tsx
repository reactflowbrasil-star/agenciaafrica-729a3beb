import { useEffect, useRef, type CSSProperties } from "react";

import { cn } from "@/lib/utils";

type GridBackdropProps = {
  className?: string;
  /** Grid cell size in px. */
  cell?: number;
};

/**
 * Editorial grid that follows the pointer. Pure CSS painting: the rAF loop only
 * updates two custom properties, so nothing is laid out or re-rendered.
 */
export function GridBackdrop({ className, cell = 64 }: GridBackdropProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let x = 50;
    let y = 42;
    let targetX = x;
    let targetY = y;

    const render = () => {
      x += (targetX - x) * 0.08;
      y += (targetY - y) * 0.08;
      element.style.setProperty("--grid-x", `${x.toFixed(2)}%`);
      element.style.setProperty("--grid-y", `${y.toFixed(2)}%`);
      raf =
        Math.abs(targetX - x) > 0.05 || Math.abs(targetY - y) > 0.05
          ? requestAnimationFrame(render)
          : 0;
    };

    const onPointerMove = (event: PointerEvent) => {
      targetX = (event.clientX / window.innerWidth) * 100;
      targetY = (event.clientY / window.innerHeight) * 100;
      if (!raf) raf = requestAnimationFrame(render);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
      style={{ "--grid-cell": `${cell}px` } as CSSProperties}
    >
      <div className="africa-grid-lines absolute inset-0" />
      <div className="africa-grid-glow absolute inset-0" />
    </div>
  );
}
