import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export interface TextPressureProps {
  text: string;
  as?: "h1" | "h2" | "div";
  className?: string;
  minWeight?: number;
  maxWeight?: number;
  minWidth?: number;
  maxWidth?: number;
  maxSlant?: number;
  radius?: number;
}

/**
 * Superdesign TextPressure — 60fps variable-font proximity kinetic typography (Roboto Flex).
 */
export function TextPressure({
  text,
  as: Tag = "h1",
  className,
  minWeight = 280,
  maxWeight = 940,
  minWidth = 82,
  maxWidth = 140,
  maxSlant = -8,
  radius = 280,
}: TextPressureProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const pointerRef = useRef({ x: -9999, y: -9999, active: false });
  const smoothRef = useRef({ x: -9999, y: -9999 });
  const chars = Array.from(text);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      charRefs.current.forEach((s) => {
        if (s) s.style.fontVariationSettings = `"wght" 650, "wdth" 105, "slnt" 0, "opsz" 144`;
      });
      return;
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (!pointerRef.current.active) {
        smoothRef.current.x = e.clientX;
        smoothRef.current.y = e.clientY;
      }
      pointerRef.current = { x: e.clientX, y: e.clientY, active: true };
    };
    const onLeave = () => {
      pointerRef.current.active = false;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    let rafId = 0;
    const tick = (now: number) => {
      const rect = container.getBoundingClientRect();
      let tx = pointerRef.current.x;
      let ty = pointerRef.current.y;
      if (!pointerRef.current.active) {
        const wave = (Math.sin(now * 0.0011) + 1) * 0.5;
        tx = rect.left + rect.width * (0.15 + wave * 0.7);
        ty = rect.top + rect.height * 0.5;
      }
      smoothRef.current.x += (tx - smoothRef.current.x) * 0.14;
      smoothRef.current.y += (ty - smoothRef.current.y) * 0.14;

      const maxDist = Math.max(radius, rect.width * 0.28);
      for (let i = 0; i < charRefs.current.length; i++) {
        const span = charRefs.current[i];
        if (!span) continue;
        const cRect = span.getBoundingClientRect();
        const dist = Math.hypot(
          smoothRef.current.x - (cRect.left + cRect.width / 2),
          smoothRef.current.y - (cRect.top + cRect.height / 2)
        );
        const raw = Math.max(0, 1 - dist / maxDist);
        const t = raw * raw * (3 - 2 * raw);
        const wght = Math.round(minWeight + (maxWeight - minWeight) * t);
        const wdth = Math.round(minWidth + (maxWidth - minWidth) * t);
        const slnt = Number((maxSlant * t).toFixed(2));
        span.style.fontVariationSettings = `"wght" ${wght}, "wdth" ${wdth}, "slnt" ${slnt}, "opsz" 144`;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [text, minWeight, maxWeight, minWidth, maxWidth, maxSlant, radius]);

  return (
    <div ref={containerRef} className="w-full select-none">
      <Tag aria-label={text} className={cn("font-variable leading-[0.95] tracking-[-0.03em]", className)}>
        {chars.map((char, i) => (
          <span
            key={`${i}-${char}`}
            ref={(el) => {
              charRefs.current[i] = el;
            }}
            aria-hidden="true"
            className="inline-block"
          >
            {char === " " ? "\u00A0" : char}
          </span>
        ))}
      </Tag>
    </div>
  );
}

export default TextPressure;
