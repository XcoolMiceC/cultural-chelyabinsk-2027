import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";

/**
 * 21st.dev Liquid Glass Tab Bar (#44972) — adapted for Культурный Челябинск 2027
 *
 * A floating bottom dock whose top rim opens into a smooth curved notch under the active route.
 * The active icon rides in a liquid-glass bubble that stretches and glides on navigation.
 */
export type TabBarItem = {
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
  badge?: string;
};

export type TabBarGlass = {
  blur?: number;
  opacity?: number;
  saturation?: number;
  tint?: string;
  edge?: number;
  distortion?: number;
};

export type LiquidGlassTabBarProps = {
  items: TabBarItem[];
  activeId?: string;
  label?: string;
  notchDepth?: number;
  glass?: TabBarGlass;
  accent?: string;
  onAccent?: string;
  motion?: boolean;
  speed?: number;
  placement?: "inline" | "fixed";
  onNavigate?: (item: TabBarItem, event: MouseEvent<HTMLAnchorElement>) => void;
  className?: string;
  style?: CSSProperties;
};

const TOP = 30;
const BAR = 58;
const HEIGHT = TOP + BAR;
const RADIUS = BAR / 2;
const BUBBLE = 46;
const GAP = 5;

const clamp = (value: number | undefined, fallback: number, min: number, max: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;

function topEdge(x: number, width: number, center: number, depth: number, scoop: number) {
  const edge = Math.min(x, width - x);
  const corner =
    edge < RADIUS ? RADIUS - Math.sqrt(Math.max(0, RADIUS * RADIUS - (RADIUS - edge) ** 2)) : 0;
  const t = Math.min(1, Math.abs(x - center) / scoop);
  return TOP + Math.max(corner, depth * (1 - t * t) ** 2);
}

function barPath(width: number, center: number, depth: number, scoop: number) {
  let path = `M0 ${TOP + RADIUS}`;
  for (let x = 0; x < width; x += 2) {
    path += `L${x} ${topEdge(x, width, center, depth, scoop).toFixed(2)}`;
  }
  return `${path}L${width} ${TOP + RADIUS}A${RADIUS} ${RADIUS} 0 0 1 ${width - RADIUS} ${HEIGHT}H${RADIUS}A${RADIUS} ${RADIUS} 0 0 1 0 ${TOP + RADIUS}Z`;
}

const LGD_STYLES = `
.lgd {
  --lgd-card: var(--card, #ffffff);
  --lgd-ink: var(--foreground, #031a29);
  --lgd-accent: var(--accent, #2f8f6f);
  --lgd-on-accent: var(--accent-foreground, #ffffff);
  --lgd-focus: var(--ring, #2f8f6f);
  --lgd-tint: var(--lgd-card);
  --lgd-halo: color-mix(in srgb, var(--lgd-card) 92%, transparent);
  --lgd-light: #ffffff;
  --lgd-shade: #031a29;
  box-sizing: border-box;
  inline-size: 100%;
  min-inline-size: 0;
  color: var(--lgd-ink);
  font: inherit;
}
.lgd[data-placement="fixed"] {
  position: fixed;
  inset-inline: 0;
  inset-block-end: 0;
  z-index: 45;
  padding: 0 max(14px, env(safe-area-inset-left)) calc(12px + env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-right));
  pointer-events: none;
}
.lgd *, .lgd *::before, .lgd *::after { box-sizing: border-box; }

.lgd-rail {
  position: relative;
  inline-size: 100%;
  max-inline-size: 420px;
  block-size: ${HEIGHT}px;
  margin-inline: auto;
  pointer-events: auto;
}
.lgd-shadow {
  position: absolute;
  inset: auto 8% -8px;
  block-size: 24px;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, color-mix(in srgb, var(--lgd-shade) 24%, transparent) 0%, transparent 72%);
  pointer-events: none;
}
.lgd-surface {
  position: absolute;
  inset: 0;
  clip-path: inset(${TOP}px 0 0 round ${RADIUS}px);
  background:
    linear-gradient(to bottom, rgba(255,255,255,0.42), rgba(255,255,255,0.08) 46%, rgba(255,255,255,0.2)),
    color-mix(in srgb, var(--lgd-tint) calc(var(--lgd-fill) * 100%), transparent);
  -webkit-backdrop-filter: blur(var(--lgd-frost)) saturate(var(--lgd-saturation)) brightness(1.03);
  backdrop-filter: blur(var(--lgd-frost)) saturate(var(--lgd-saturation)) brightness(1.03);
  pointer-events: none;
}
.lgd { --lgd-frost: max(var(--lgd-blur), 10px); --lgd-fill: max(var(--lgd-opacity), .82); }
.lgd[data-lensed] { --lgd-frost: var(--lgd-blur); --lgd-fill: var(--lgd-opacity); }
.lgd[data-lensed] .lgd-surface {
  backdrop-filter: var(--lgd-lens, blur(0px)) blur(var(--lgd-frost)) saturate(var(--lgd-saturation)) brightness(1.03);
}
.lgd-svg { position: absolute; inset: 0 auto auto 0; overflow: visible; pointer-events: none; }
.lgd-svg path { fill: none; stroke-linejoin: round; }
.lgd-glow { stroke: var(--lgd-light); stroke-width: 3.5; opacity: calc(var(--lgd-edge) * .26); }
.lgd-rim { stroke-width: 1.4; opacity: var(--lgd-edge); }
.lgd-outline { stroke: var(--lgd-shade); stroke-width: 1; opacity: .16; translate: 0 .5px; }
.lgd-rail:not([data-ready]) :is(.lgd-svg, .lgd-bubble) { visibility: hidden; }

.lgd-bubble {
  position: absolute;
  inset: 0 auto auto 0;
  inline-size: ${BUBBLE}px;
  block-size: ${BUBBLE}px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: var(--lgd-on-accent);
  background:
    radial-gradient(120% 90% at 50% 0%, rgba(255,255,255,0.32), transparent 58%),
    var(--lgd-accent);
  -webkit-backdrop-filter: blur(6px) saturate(1.3);
  backdrop-filter: blur(6px) saturate(1.3);
  box-shadow:
    inset 0 1px 1px rgba(255,255,255,0.6),
    inset 0 -8px 10px -8px rgba(3,26,41,0.45),
    0 12px 22px -10px rgba(3,26,41,0.55);
  will-change: transform;
  pointer-events: none;
  transition: background-color 350ms ease;
}
.lgd-bubble-icon { display: grid; animation: lgd-icon .32s cubic-bezier(.16, 1, .3, 1); }
@keyframes lgd-icon { from { opacity: 0; scale: .65; } }

.lgd-links {
  position: absolute;
  inset: 0;
  display: flex;
  padding-inline: 12px;
}
.lgd-link {
  position: relative;
  flex: 1 1 0;
  min-inline-size: 44px;
  display: flex;
  justify-content: center;
  padding-block-start: ${TOP + 10}px;
  border-radius: ${RADIUS}px;
  color: inherit;
  text-decoration: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}
.lgd-link:focus-visible { outline: none; }
.lgd-link:focus-visible::before {
  content: "";
  position: absolute;
  inset: ${TOP + 4}px 3px 4px;
  border-radius: ${RADIUS - 4}px;
  outline: 2px solid var(--lgd-focus);
}
.lgd-icon {
  display: grid;
  block-size: 22px;
  place-items: center;
  transition: translate .28s cubic-bezier(.16, 1, .3, 1), scale .2s;
}
.lgd-icon svg, .lgd-bubble svg { inline-size: 20px; block-size: 20px; stroke-width: 1.9; }
.lgd-link:hover .lgd-icon { translate: 0 -2px; }
.lgd-link:active .lgd-icon { scale: .92; }
.lgd-rail[data-ready] .lgd-link[aria-current="page"] .lgd-icon { visibility: hidden; }
.lgd-label {
  position: absolute;
  inset-block-end: 8px;
  inset-inline: 2px;
  overflow: hidden;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.15;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--lgd-ink);
  text-shadow: 0 0 6px var(--lgd-halo);
}
.lgd-link[aria-current="page"] .lgd-label { font-weight: 700; }
.lgd-badge {
  position: absolute;
  inset-block-start: ${TOP + 8}px;
  inset-inline-start: calc(50% + 9px);
  inline-size: 7px;
  block-size: 7px;
  border-radius: 50%;
  background: var(--pin-orange, #d95e38);
  box-shadow: 0 0 0 2px var(--lgd-card);
}
.lgd-link[aria-current="page"] .lgd-badge { display: none; }
`;

function usePrefersReduced(motion: boolean) {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return reduced || !motion;
}

const SVG_NS = "http://www.w3.org/2000/svg";

function useEdgeRefraction(
  root: RefObject<HTMLDivElement | null>,
  distortion: number,
  id: string
) {
  useEffect(() => {
    const node = root.current;
    const chromium =
      /Chrome|Chromium|Edg/.test(navigator.userAgent) && !/CriOS/.test(navigator.userAgent);
    if (!node || distortion === 0 || !chromium || !CSS.supports("backdrop-filter", "url(#lens)")) {
      return;
    }

    const calm = window.matchMedia(
      "(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)"
    );
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.setAttribute("aria-hidden", "true");
    svg.style.position = "absolute";
    node.append(svg);

    const built = new Map<string, string>();
    let frame = 0;

    const build = () => {
      frame = 0;
      for (const lens of node.querySelectorAll<HTMLElement>("[data-lens]")) {
        const kind = lens.dataset.lens ?? "";
        const width = lens.offsetWidth;
        const height = lens.offsetHeight;
        if (calm.matches || !width || !height) {
          lens.style.removeProperty("--lgd-lens");
          lens.style.removeProperty("mask-image");
          delete node.dataset.lensed;
          built.delete(kind);
          continue;
        }
        const signature = `${width}:${height}`;
        if (built.get(kind) === signature) continue;

        const distance =
          kind === "rail"
            ? (x: number, y: number) => {
                const dx = Math.abs(x - width / 2) - width / 2 + RADIUS;
                const dy = Math.abs(y - TOP - RADIUS);
                return Math.hypot(Math.max(dx, 0), dy) - RADIUS;
              }
            : (x: number, y: number) => Math.hypot(x - width / 2, y - height / 2) - width / 2;

        const map = document.createElement("canvas");
        map.width = Math.min(240, Math.ceil(width / 2));
        map.height = Math.ceil(height / 2);
        const ctx = map.getContext("2d");
        if (!ctx) continue;

        const image = ctx.createImageData(map.width, map.height);
        const bevel = kind === "rail" ? 12 : 9;
        for (let row = 0; row < map.height; row++) {
          for (let col = 0; col < map.width; col++) {
            const x = ((col + 0.5) * width) / map.width;
            const y = ((row + 0.5) * height) / map.height;
            const d = distance(x, y);
            const bend = d < 0 ? (1 - Math.min(1, -d / bevel)) ** 2 : 0;
            const gx = distance(x + 1, y) - distance(x - 1, y);
            const gy = distance(x, y + 1) - distance(x, y - 1);
            const len = Math.hypot(gx, gy) || 1;
            const px = (row * map.width + col) * 4;
            image.data[px] = 128 + (gx / len) * bend * 100;
            image.data[px + 1] = 128 + (gy / len) * bend * 100;
            image.data[px + 2] = 128;
            image.data[px + 3] = 255;
          }
        }
        ctx.putImageData(image, 0, 0);

        const filterId = `lgd-lens-${id}-${kind}`;
        svg.querySelector(`#${filterId}`)?.remove();
        const filter = document.createElementNS(SVG_NS, "filter");
        const source = document.createElementNS(SVG_NS, "feImage");
        const setAttrs = (el: SVGElement, values: Record<string, string>) => {
          for (const [k, v] of Object.entries(values)) el.setAttribute(k, v);
        };
        setAttrs(filter, {
          id: filterId,
          x: "0",
          y: "0",
          width: "100%",
          height: "100%",
          "color-interpolation-filters": "sRGB",
        });
        setAttrs(source, {
          href: map.toDataURL(),
          width: "100%",
          height: "100%",
          preserveAspectRatio: "none",
          result: "map",
        });
        filter.append(source);

        const strength = kind === "rail" ? distortion : distortion * 0.55;
        const displace = document.createElementNS(SVG_NS, "feDisplacementMap");
        setAttrs(displace, {
          in: "SourceGraphic",
          in2: "map",
          scale: String(strength),
          xChannelSelector: "R",
          yChannelSelector: "G",
        });
        filter.append(displace);
        svg.append(filter);

        lens.style.setProperty("--lgd-lens", `url(#${filterId})`);
        if (kind === "rail") lens.style.setProperty("mask-image", `url(#lgd-mask-${id})`);
        node.dataset.lensed = "true";
        built.set(kind, signature);
      }
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(build);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(node);
    calm.addEventListener("change", schedule);
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      calm.removeEventListener("change", schedule);
      node.querySelectorAll<HTMLElement>("[data-lens]").forEach((lens) => {
        lens.style.removeProperty("--lgd-lens");
        lens.style.removeProperty("mask-image");
      });
      delete node.dataset.lensed;
      svg.remove();
    };
  }, [root, distortion, id]);
}

function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const { key, currentTarget } = event;
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
  const links = Array.from(currentTarget.querySelectorAll("a"));
  const index = links.findIndex((link) => link === document.activeElement);
  if (index < 0) return;
  const next =
    key === "Home"
      ? 0
      : key === "End"
        ? links.length - 1
        : (index + (key === "ArrowRight" ? 1 : -1) + links.length) % links.length;
  event.preventDefault();
  links[next]?.focus();
}

export function LiquidGlassTabBar({
  items,
  activeId,
  label = "Основная навигация",
  notchDepth = 0.9,
  glass,
  accent,
  onAccent,
  motion = true,
  speed = 1.15,
  placement = "fixed",
  onNavigate,
  className = "",
  style,
}: LiquidGlassTabBarProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const root = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const rim = useRef<SVGPathElement>(null);
  const glow = useRef<SVGPathElement>(null);
  const outline = useRef<SVGPathElement>(null);
  const cutout = useRef<SVGPathElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const pose = useRef<{ x: number; width: number } | null>(null);
  const [layout, setLayout] = useState<{ width: number; center: number | null; slot: number }>({
    width: 0,
    center: null,
    slot: 0,
  });

  const reduced = usePrefersReduced(motion);
  const index = items.findIndex((item) => item.id === activeId);
  const depth = 22 + clamp(notchDepth, 0.9, 0, 1.4) * 7;
  const resolvedSpeed = clamp(speed, 1.15, 0.5, 2);
  const distortion = clamp(glass?.distortion, 0, 0, 60);

  useEdgeRefraction(root, distortion, id);

  useEffect(() => {
    const node = rail.current;
    if (!node) return;
    const measure = () => {
      const current = node.querySelector<HTMLElement>('a[aria-current="page"]');
      const width = node.clientWidth;
      const center = current ? current.offsetLeft + current.offsetWidth / 2 : null;
      const slot = node.querySelector<HTMLElement>("a")?.offsetWidth ?? 0;
      setLayout((old) =>
        old.width === width && old.center === center && old.slot === slot
          ? old
          : { width, center, slot }
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    measure();
    return () => observer.disconnect();
  }, [items.length, index]);

  useEffect(() => {
    const node = rail.current;
    const { width, center, slot } = layout;
    if (!node || !width) return;
    const scoop = Math.min(46, Math.max(28, slot * 0.78));

    const paint = (x: number | null, drag: number) => {
      const bowl = x === null ? 0 : depth * (1 - 0.25 * drag);
      const path = barPath(width, x ?? 0, bowl, scoop * (1 + 0.3 * drag));
      if (surface.current) surface.current.style.clipPath = `path("${path}")`;
      rim.current?.setAttribute("d", path);
      glow.current?.setAttribute("d", path);
      outline.current?.setAttribute("d", path);
      cutout.current?.setAttribute("d", path);
      if (bubble.current && x !== null) {
        bubble.current.style.transform = `translate3d(${x - BUBBLE / 2}px, ${TOP + bowl - BUBBLE - GAP}px, 0) scale(${1 + 0.14 * drag}, ${1 - 0.1 * drag})`;
      }
    };
    const settle = () => {
      node.dataset.ready = "true";
    };

    const from = pose.current;
    if (
      center === null ||
      !from ||
      from.width !== width ||
      reduced ||
      Math.abs(from.x - center) < 0.5
    ) {
      pose.current = center === null ? null : { x: center, width };
      paint(center, 0);
      settle();
      return;
    }

    const origin = from.x;
    const duration = 520 / resolvedSpeed;
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const progress = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const x = origin + (center - origin) * progress;
      pose.current = { x, width };
      paint(x, Math.sin(Math.PI * progress) * Math.min(1, Math.abs(center - origin) / 240));
      if (t < 1) frame = requestAnimationFrame(tick);
      else settle();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [layout, depth, resolvedSpeed, reduced]);

  if (items.length === 0) return null;

  const variables = {
    "--lgd-blur": `${clamp(glass?.blur, 14, 0, 40)}px`,
    "--lgd-opacity": clamp(glass?.opacity, 0.78, 0, 0.96),
    "--lgd-saturation": clamp(glass?.saturation, 1.5, 0.5, 2),
    "--lgd-edge": clamp(glass?.edge, 0.9, 0, 1),
    ...(glass?.tint ? { "--lgd-tint": glass.tint } : {}),
    ...(accent ? { "--lgd-accent": accent } : {}),
    ...(onAccent ? { "--lgd-on-accent": onAccent } : {}),
    ...style,
  } as CSSProperties;

  return (
    <div ref={root} className={`lgd ${className}`} data-placement={placement} style={variables}>
      <style>{LGD_STYLES}</style>
      <nav ref={rail} className="lgd-rail" aria-label={label}>
        <span className="lgd-shadow" aria-hidden="true" />
        <div ref={surface} className="lgd-surface" data-lens="rail" aria-hidden="true">
          <svg className="lgd-svg" width={layout.width} height={HEIGHT} focusable="false">
            <path ref={glow} className="lgd-glow" />
          </svg>
        </div>
        <svg
          className="lgd-svg"
          width={layout.width}
          height={HEIGHT}
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <linearGradient
              id={`lgd-rim-${id}`}
              gradientUnits="userSpaceOnUse"
              x1="0"
              y1={TOP}
              x2={layout.width}
              y2={HEIGHT}
            >
              <stop offset="0" style={{ stopColor: "var(--lgd-light)", stopOpacity: 0.95 }} />
              <stop offset=".32" style={{ stopColor: "var(--lgd-light)", stopOpacity: 0.3 }} />
              <stop offset=".68" style={{ stopColor: "var(--lgd-light)", stopOpacity: 0.2 }} />
              <stop offset="1" style={{ stopColor: "var(--lgd-light)", stopOpacity: 0.85 }} />
            </linearGradient>
            <mask
              id={`lgd-mask-${id}`}
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              width={layout.width}
              height={HEIGHT}
            >
              <path ref={cutout} style={{ fill: "white" }} />
            </mask>
          </defs>
          <path ref={outline} className="lgd-outline" />
          <path ref={rim} className="lgd-rim" stroke={`url(#lgd-rim-${id})`} />
        </svg>

        <div className="lgd-links" onKeyDown={moveFocus}>
          {items.map((item, i) => (
            <a
              key={item.id}
              className="lgd-link"
              href={item.href}
              aria-current={i === index ? "page" : undefined}
              aria-label={item.badge ? `${item.label} (${item.badge})` : undefined}
              onClick={(event) => {
                if (
                  !event.defaultPrevented &&
                  event.button === 0 &&
                  !event.ctrlKey &&
                  !event.metaKey &&
                  !event.shiftKey
                ) {
                  onNavigate?.(item, event);
                }
              }}
            >
              <span className="lgd-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span className="lgd-label">{item.label}</span>
              {item.badge && <span className="lgd-badge" aria-hidden="true" />}
            </a>
          ))}
        </div>

        {index >= 0 && (
          <div ref={bubble} className="lgd-bubble" data-lens="bubble" aria-hidden="true">
            <span key={activeId} className="lgd-bubble-icon">
              {items[index].icon}
            </span>
          </div>
        )}
      </nav>
    </div>
  );
}

export default LiquidGlassTabBar;
