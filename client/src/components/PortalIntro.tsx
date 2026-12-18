import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ArrowRight, X } from "lucide-react";
import { TextPressure } from "@/components/effects/TextPressure";
import { TextBlurReveal } from "@/components/effects/TextBlurReveal";

const PORTAL_STORAGE_KEY = "chelyabinsk-portal-seen-v3";

interface PortalIntroProps {
  replayToken: number;
  onDismissed?: () => void;
}

/**
 * Superdesign Portal Hero (split curtain parting to uncover the live map)
 * + Superdesign TextPressure ("ЧЕЛЯБИНСК") & TextBlurReveal.
 */
export function PortalIntro({ replayToken, onDismissed }: PortalIntroProps) {
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      return !sessionStorage.getItem(PORTAL_STORAGE_KEY);
    } catch {
      return true;
    }
  });
  const [parting, setParting] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const leftDoorRef = useRef<HTMLDivElement>(null);
  const rightDoorRef = useRef<HTMLDivElement>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const seamRef = useRef<HTMLDivElement>(null);

  // Reopen whenever user requests replay from StaggeredMenu
  useEffect(() => {
    if (replayToken === 0) return;
    setParting(false);
    setVisible(true);
  }, [replayToken]);

  // Reset transforms on mount/replay
  useEffect(() => {
    if (!visible) return;
    if (leftDoorRef.current) gsap.set(leftDoorRef.current, { xPercent: 0 });
    if (rightDoorRef.current) gsap.set(rightDoorRef.current, { xPercent: 0 });
    if (centerRef.current) gsap.set(centerRef.current, { opacity: 1, scale: 1 });
    if (seamRef.current) gsap.set(seamRef.current, { opacity: 1, scaleY: 1 });
  }, [visible]);

  const handleOpenMap = useCallback(() => {
    if (parting) return;
    setParting(true);
    try {
      sessionStorage.setItem(PORTAL_STORAGE_KEY, "1");
    } catch {
      // ignore storage errors
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !leftDoorRef.current || !rightDoorRef.current) {
      setVisible(false);
      onDismissed?.();
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        setVisible(false);
        setParting(false);
        onDismissed?.();
      },
    });

    tl.to(centerRef.current, {
      opacity: 0,
      scale: 0.94,
      duration: 0.34,
      ease: "power2.in",
    })
      .to(
        seamRef.current,
        {
          scaleY: 0,
          opacity: 0,
          duration: 0.28,
          ease: "power2.in",
        },
        "<"
      )
      .to(
        leftDoorRef.current,
        {
          xPercent: -102,
          duration: 0.95,
          ease: "power4.inOut",
        },
        "-=0.06"
      )
      .to(
        rightDoorRef.current,
        {
          xPercent: 102,
          duration: 0.95,
          ease: "power4.inOut",
        },
        "<"
      );
  }, [parting, onDismissed]);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") {
        handleOpenMap();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [visible, handleOpenMap]);

  if (!visible) return null;

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="Вход на интерактивную карту «Культурный Челябинск 2027»"
      className="fixed inset-0 z-[95] flex overflow-hidden"
    >
      {/* Left Door: Archival Chelyabinsk Panorama ("Было") */}
      <div
        ref={leftDoorRef}
        className="relative flex h-full w-1/2 flex-col justify-between overflow-hidden bg-[#2E251E] p-6 text-[#FFFCF5] sm:p-10"
      >
        <img
          src={`${import.meta.env.BASE_URL}images/portal-history.webp`}
          alt="Историческая панорама Челябинска начала XX века"
          decoding="async"
          className="pointer-events-none absolute inset-0 size-full object-cover object-center opacity-80 sepia-[0.28] contrast-[1.04]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#251C15]/75 via-[#2E251E]/25 to-[#251C15]/82"
        />

        <div className="relative z-10 flex items-center gap-2.5">
          <span className="inline-block size-2 rounded-full bg-[#D9A773]" />
          <span className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#F5E6D3] uppercase drop-shadow-sm">
            Было · 1903–1990
          </span>
        </div>

        <div className="relative z-10 max-w-xs">
          <div className="font-mono text-[11px] tracking-[0.12em] text-[#F5E6D3] uppercase drop-shadow-sm">
            Старый Челябинск · панорама города
          </div>
          <p className="mt-2 hidden font-display text-2xl leading-snug font-medium text-[#FFFCF5] drop-shadow-sm md:block">
            Купеческие особняки, первые храмы и тихие улицы дореволюционного города.
          </p>
        </div>
      </div>

      {/* Right Door: Contemporary Chelyabinsk Panorama ("Стало") */}
      <div
        ref={rightDoorRef}
        className="relative flex h-full w-1/2 flex-col justify-between overflow-hidden bg-[#031A29] p-6 text-[#F7F5F0] sm:p-10"
      >
        <img
          src={`${import.meta.env.BASE_URL}images/portal-today.webp`}
          alt="Современный вечерний Челябинск и Свято-Троицкий храм"
          decoding="async"
          className="pointer-events-none absolute inset-0 size-full object-cover object-center opacity-85 contrast-[1.03]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#031A29]/70 via-[#031A29]/18 to-[#031A29]/82"
        />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-block size-2 rounded-full bg-[#2F8F6F]" />
            <span className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#D7F0E6] uppercase drop-shadow-sm">
              Стало · 2027
            </span>
          </div>

          <button
            type="button"
            onClick={handleOpenMap}
            aria-label="Пропустить заставку"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-black/35 px-3 py-1.5 text-xs font-medium text-white/95 backdrop-blur-md transition-colors hover:border-white/50 hover:bg-black/50"
          >
            <span className="hidden sm:inline">Пропустить</span>
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative z-10 ml-auto max-w-xs text-right">
          <div className="font-mono text-[11px] tracking-[0.12em] text-[#D7F0E6] uppercase drop-shadow-sm">
            Культурная столица · 55.17° N
          </div>
          <p className="mt-2 hidden font-display text-2xl leading-snug font-medium text-[#F7F5F0] drop-shadow-sm md:block">
            Вечерние огни города, набережная Миасса и живая карта горожан.
          </p>
        </div>
      </div>

      {/* Central Hairline Seam */}
      <div
        ref={seamRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-white/55 to-transparent"
      />

      {/* Central Architectural Seal + Kinetic TextPressure */}
      <div
        ref={centerRef}
        className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-5 text-center"
      >
        <div className="pointer-events-auto flex w-full max-w-3xl flex-col items-center rounded-3xl border border-white/22 bg-[#031A29]/62 px-6 py-7 shadow-[0_32px_80px_-20px_rgba(0,0,0,0.65)] backdrop-blur-md sm:px-10 sm:py-10">
          <img
            src={`${import.meta.env.BASE_URL}images/logo.webp`}
            alt="Логотип проекта «Культурный Челябинск — 2027»"
            className="mb-3 h-14 w-auto object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)] sm:h-16"
          />

          <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 font-mono text-[11px] font-medium tracking-[0.18em] text-[#F7F5F0] uppercase">
            <span>Культурная столица России · 2027</span>
          </div>

          <TextPressure
            text="ЧЕЛЯБИНСК"
            as="h1"
            className="text-center text-[clamp(2.5rem,9vw,6.2rem)] font-bold text-[#F7F5F0] drop-shadow-[0_6px_28px_rgba(0,0,0,0.45)]"
            minWeight={320}
            maxWeight={920}
            minWidth={85}
            maxWidth={132}
          />

          <TextBlurReveal
            text="Две эпохи города на одной живой карте"
            as="p"
            className="mt-4 justify-center font-display text-xl font-medium text-[#EFECE3] sm:text-2xl"
          />

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleOpenMap}
              className="group inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-[#F7F5F0] px-7 py-3.5 text-sm font-bold text-[#031A29] shadow-[0_14px_34px_-10px_rgba(0,0,0,0.5)] transition-[background-color,transform] duration-200 hover:bg-white active:scale-[0.98]"
            >
              <span>Открыть карту времени</span>
              <ArrowRight
                className="size-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </button>
          </div>

          <div className="mt-5 font-mono text-[11px] tracking-[0.12em] text-white/60 uppercase">
            1903 · 1930 · 1960 · 1990 · 2027
          </div>
        </div>
      </div>
    </div>
  );
}

export default PortalIntro;
