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
 * Superdesign TextPressure — zero-layout-thrash cached-geometry 60fps variable-font kinetic typography.
 * Caches character centers once on mount & ResizeObserver so requestAnimationFrame never triggers reflow.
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

    // Cache bounding geometry outside RAF to prevent forced synchronous layout (reflow) every frame
    let box = { left: 0, width: 1, cy: 0 };
    let centers: { cx: number; cy: number }[] = [];
    const lastApplied: string[] = new Array(chars.length).fill("");

    const measure = () => {
      const rect = container.getBoundingClientRect();
      box = {
        left: rect.left,
        width: Math.max(1, rect.width),
        cy: rect.top + rect.height * 0.5,
      };
      centers = charRefs.current.map((span) => {
        if (!span) return { cx: box.left, cy: box.cy };
        const r = span.getBoundingClientRect();
        return { cx: r.left + r.width * 0.5, cy: r.top + r.height * 0.5 };
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    window.addEventListener("resize", measure, { passive: true });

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
      rafId = requestAnimationFrame(tick);
      if (document.hidden) return;

      let tx = pointerRef.current.x;
      let ty = pointerRef.current.y;
      if (!pointerRef.current.active) {
        const wave = (Math.sin(now * 0.0011) + 1) * 0.5;
        tx = box.left + box.width * (0.15 + wave * 0.7);
        ty = box.cy;
      }

      const dx = tx - smoothRef.current.x;
      const dy = ty - smoothRef.current.y;
      if (pointerRef.current.active && Math.abs(dx) < 0.35 && Math.abs(dy) < 0.35) {
        return;
      }
      smoothRef.current.x += dx * 0.14;
      smoothRef.current.y += dy * 0.14;

      const maxDist = Math.max(radius, box.width * 0.28);
      for (let i = 0; i < charRefs.current.length; i++) {
        const span = charRefs.current[i];
        const center = centers[i];
        if (!span || !center) continue;
        const dist = Math.hypot(
          smoothRef.current.x - center.cx,
          smoothRef.current.y - center.cy
        );
        const raw = Math.max(0, 1 - dist / maxDist);
        const t = raw * raw * (3 - 2 * raw);
        const wght = Math.round((minWeight + (maxWeight - minWeight) * t) / 4) * 4;
        const wdth = Math.round(minWidth + (maxWidth - minWidth) * t);
        const slnt = Math.round(maxSlant * t * 10) / 10;
        const nextVal = `"wght" ${wght}, "wdth" ${wdth}, "slnt" ${slnt}, "opsz" 144`;
        if (lastApplied[i] !== nextVal) {
          lastApplied[i] = nextVal;
          span.style.fontVariationSettings = nextVal;
        }
      }
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [text, chars.length, minWeight, maxWeight, minWidth, maxWidth, maxSlant, radius]);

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
