import { useMemo, type CSSProperties } from "react";

/**
 * Superdesign GradualBlur — multi-layered exponential optical blur edge inside drawers/lists.
 */
export function GradualBlur({
  position = "bottom",
  height = "3.75rem",
  strength = 1.4,
  divCount = 5,
  className = "",
}: {
  position?: "top" | "bottom";
  height?: string;
  strength?: number;
  divCount?: number;
  className?: string;
}) {
  const layers = useMemo(() => {
    const arr: React.ReactNode[] = [];
    const inc = 100 / divCount;
    const dir = position === "top" ? "to top" : "to bottom";
    for (let i = 1; i <= divCount; i++) {
      const t = 1 - Math.pow(1 - i / divCount, 2);
      const blurRem = Math.pow(2, t * 3.2) * 0.05 * strength;
      const p1 = Math.round((inc * i - inc) * 10) / 10;
      const p2 = Math.round(inc * i * 10) / 10;
      const p3 = Math.round((inc * i + inc) * 10) / 10;
      const p4 = Math.round((inc * i + inc * 2) * 10) / 10;
      let grad = `transparent ${p1}%, black ${p2}%`;
      if (p3 <= 100) grad += `, black ${p3}%`;
      if (p4 <= 100) grad += `, transparent ${p4}%`;

      const style: CSSProperties = {
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        maskImage: `linear-gradient(${dir}, ${grad})`,
        WebkitMaskImage: `linear-gradient(${dir}, ${grad})`,
        backdropFilter: `blur(${blurRem.toFixed(3)}rem)`,
        WebkitBackdropFilter: `blur(${blurRem.toFixed(3)}rem)`,
      };
      arr.push(<div key={i} style={style} />);
    }
    return arr;
  }, [divCount, position, strength]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 z-20 ${
        position === "top" ? "top-0" : "bottom-0"
      } ${className}`}
      style={{ height }}
    >
      <div className="relative size-full">{layers}</div>
    </div>
  );
}

export default GradualBlur;
