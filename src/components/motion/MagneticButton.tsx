import { useEffect, useRef, type ReactNode } from "react";

import { cn } from "@/lib/utils";

type MagneticButtonProps = {
  children: ReactNode;
  className?: string;
  /** Fraction of the pointer offset applied as translation. */
  strength?: number;
  href?: string;
  target?: string;
  rel?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  ariaLabel?: string;
};

const MAX_X = 16;
const MAX_Y = 12;

/** Pointer-following CTA. Falls back to a static element on touch and reduced motion. */
export function MagneticButton({
  children,
  className,
  strength = 0.3,
  href,
  target,
  rel,
  onClick,
  type = "button",
  ariaLabel,
}: MagneticButtonProps) {
  const ref = useRef<HTMLAnchorElement & HTMLButtonElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let raf = 0;

    const render = () => {
      currentX += (targetX - currentX) * 0.18;
      currentY += (targetY - currentY) * 0.18;
      const settled = Math.abs(targetX - currentX) < 0.15 && Math.abs(targetY - currentY) < 0.15;
      if (settled) {
        currentX = targetX;
        currentY = targetY;
      }
      element.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`;
      raf = settled ? 0 : requestAnimationFrame(render);
    };

    const start = () => {
      if (!raf) raf = requestAnimationFrame(render);
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      const offsetX = event.clientX - (rect.left + rect.width / 2);
      const offsetY = event.clientY - (rect.top + rect.height / 2);
      targetX = Math.max(-MAX_X, Math.min(MAX_X, offsetX * strength));
      targetY = Math.max(-MAX_Y, Math.min(MAX_Y, offsetY * strength));
      element.style.willChange = "transform";
      start();
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      start();
    };

    element.addEventListener("pointermove", onPointerMove);
    element.addEventListener("pointerleave", onPointerLeave);

    return () => {
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerleave", onPointerLeave);
      if (raf) cancelAnimationFrame(raf);
      element.style.transform = "";
      element.style.willChange = "";
    };
  }, [strength]);

  if (href) {
    return (
      <a
        ref={ref}
        href={href}
        target={target}
        rel={rel}
        onClick={onClick}
        aria-label={ariaLabel}
        className={cn("inline-flex", className)}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      ref={ref}
      type={type}
      onClick={onClick}
      aria-label={ariaLabel}
      className={cn("inline-flex", className)}
    >
      {children}
    </button>
  );
}
