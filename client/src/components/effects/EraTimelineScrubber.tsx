import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import type { LayerKey } from "@/types";

export interface DecadeStop {
  year: number;
  label: string;
  era: LayerKey;
  subtitle: string;
}

export const DECADE_STOPS: DecadeStop[] = [
  { year: 1903, label: "1903", era: "history", subtitle: "Народный дом" },
  { year: 1930, label: "1930", era: "history", subtitle: "Авангард" },
  { year: 1960, label: "1960", era: "history", subtitle: "Оттепель" },
  { year: 1990, label: "1990", era: "history", subtitle: "Перемена эпох" },
  { year: 2027, label: "2027", era: "today", subtitle: "Культурная столица" },
];

/**
 * Superdesign Timeline: Chapter Scrubber — responsive Leica-lens precision decade scrubber.
 */
export function EraTimelineScrubber({
  activeYear,
  onSelectYear,
  compact = false,
  className,
}: {
  activeYear: number;
  onSelectYear: (stop: DecadeStop, origin?: { x: number; y: number }) => void;
  compact?: boolean;
  className?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <div
      role="tablist"
      aria-label="Шкала десятилетий Челябинска"
      className={cn(
        "pointer-events-auto inline-flex max-w-full items-center gap-0.5 rounded-full border border-border bg-card/94 p-1 shadow-[0_14px_36px_-10px_rgba(3,26,41,0.28)] backdrop-blur-[8px] sm:gap-1 sm:p-1.5",
        compact && "w-full justify-between",
        className
      )}
    >
      {DECADE_STOPS.map((stop, idx) => {
        const isActive = stop.year === activeYear;
        const isHistory = stop.era === "history";

        return (
          <div key={stop.year} className={cn("flex items-center", compact && "flex-1 justify-center")}>
            <button
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                onSelectYear(stop, {
                  x: rect.left + rect.width / 2,
                  y: rect.top + rect.height / 2,
                });
              }}
              className={cn(
                "relative flex cursor-pointer items-center justify-center gap-1.5 rounded-full font-mono font-semibold transition-colors",
                compact
                  ? "w-full px-1.5 py-1.5 text-[11px]"
                  : "px-2.5 py-1.5 text-xs sm:px-3",
                isActive ? "text-white" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {isActive && (
                <motion.span
                  layoutId={compact ? "era-scrubber-pill-mobile" : "era-scrubber-pill"}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 360, damping: 30 }
                  }
                  className={cn(
                    "absolute inset-0 rounded-full shadow-sm",
                    isHistory ? "bg-[#B54A35]" : "bg-[#2F8F6F]"
                  )}
                />
              )}
              <span className="relative z-10 tabular-nums">{stop.label}</span>
              {isActive && !compact && (
                <span className="relative z-10 hidden font-sans text-[11px] font-medium opacity-95 md:inline">
                  · {stop.subtitle}
                </span>
              )}
            </button>

            {!compact && idx < DECADE_STOPS.length - 1 && (
              <span
                aria-hidden="true"
                className="mx-0.5 hidden h-2.5 w-px bg-border sm:inline-block"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default EraTimelineScrubber;
