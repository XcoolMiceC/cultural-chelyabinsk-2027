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
 * Superdesign Portal Hero — responsive vertical split on portrait phones (top/bottom bands)
 * and horizontal split on tablet/desktop (left/right architectural curtains),
 * parting cleanly to uncover the live map.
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
  const firstDoorRef = useRef<HTMLDivElement>(null);
  const secondDoorRef = useRef<HTMLDivElement>(null);
  const centerRef = useRef<HTMLDivElement>(null);
  const seamRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (replayToken === 0) return;
    setParting(false);
    setVisible(true);
  }, [replayToken]);

  useEffect(() => {
    if (!visible) return;
    if (firstDoorRef.current) gsap.set(firstDoorRef.current, { xPercent: 0, yPercent: 0 });
    if (secondDoorRef.current) gsap.set(secondDoorRef.current, { xPercent: 0, yPercent: 0 });
    if (centerRef.current) gsap.set(centerRef.current, { opacity: 1, scale: 1 });
    if (seamRef.current) gsap.set(seamRef.current, { opacity: 1, scaleX: 1, scaleY: 1 });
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
    if (reduced || !firstDoorRef.current || !secondDoorRef.current) {
      setVisible(false);
      onDismissed?.();
      return;
    }

    const isMobilePortrait = window.matchMedia("(max-width: 639px)").matches;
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
      duration: 0.3,
      ease: "power2.in",
    })
      .to(
        seamRef.current,
        {
          opacity: 0,
          duration: 0.24,
          ease: "power2.in",
        },
        "<"
      )
      .to(
        firstDoorRef.current,
        {
          ...(isMobilePortrait ? { yPercent: -104 } : { xPercent: -102 }),
          duration: 0.9,
          ease: "power4.inOut",
        },
        "-=0.05"
      )
      .to(
        secondDoorRef.current,
        {
          ...(isMobilePortrait ? { yPercent: 104 } : { xPercent: 102 }),
          duration: 0.9,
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
      className="fixed inset-0 z-[95] flex flex-col overflow-hidden sm:flex-row"
    >
      {/* Always-accessible top-right Skip button on both mobile & desktop */}
      <button
        type="button"
        onClick={handleOpenMap}
        aria-label="Пропустить заставку"
        className="fixed top-3.5 right-3.5 z-40 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-black/40 px-3 py-1.5 text-xs font-medium text-white/95 backdrop-blur-md transition-colors hover:border-white/50 hover:bg-black/60 sm:top-6 sm:right-6"
      >
        <span className="hidden sm:inline">Пропустить</span>
        <X className="size-3.5" aria-hidden="true" />
      </button>

      {/* First Door (Top on mobile / Left on desktop): Archival Chelyabinsk ("Было") */}
      <div
        ref={firstDoorRef}
        className="relative flex h-1/2 w-full flex-col justify-between overflow-hidden bg-[#2E251E] p-4 text-[#FFFCF5] sm:h-full sm:w-1/2 sm:p-8 lg:p-10"
      >
        <img
          src={`${import.meta.env.BASE_URL}images/portal-history.webp`}
          alt="Историческая панорама Челябинска начала XX века"
          decoding="async"
          className="pointer-events-none absolute inset-0 size-full object-cover object-center opacity-80 sepia-[0.28] contrast-[1.04]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#251C15]/75 via-[#2E251E]/22 to-[#251C15]/82"
        />

        <div className="relative z-10 flex items-center gap-2">
          <span className="inline-block size-2 rounded-full bg-[#D9A773]" />
          <span className="font-mono text-[10.5px] font-semibold tracking-[0.15em] text-[#F5E6D3] uppercase drop-shadow-sm sm:text-[11px]">
            Было · 1903–1990
          </span>
        </div>

        <div className="relative z-10 hidden max-w-xs sm:block">
          <div className="font-mono text-[11px] tracking-[0.12em] text-[#F5E6D3] uppercase drop-shadow-sm">
            Старый Челябинск · панорама города
          </div>
          <p className="mt-2 hidden font-display text-2xl leading-snug font-medium text-[#FFFCF5] drop-shadow-sm md:block">
            Купеческие особняки, первые храмы и тихие улицы дореволюционного города.
          </p>
        </div>
      </div>

      {/* Second Door (Bottom on mobile / Right on desktop): Contemporary Chelyabinsk ("Стало") */}
      <div
        ref={secondDoorRef}
        className="relative flex h-1/2 w-full flex-col justify-end overflow-hidden bg-[#031A29] p-4 text-[#F7F5F0] sm:h-full sm:w-1/2 sm:justify-between sm:p-8 lg:p-10"
      >
        <img
          src={`${import.meta.env.BASE_URL}images/portal-today.webp`}
          alt="Современный вечерний Челябинск и Свято-Троицкий храм"
          decoding="async"
          className="pointer-events-none absolute inset-0 size-full object-cover object-center opacity-85 contrast-[1.03]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#031A29]/68 via-[#031A29]/18 to-[#031A29]/84"
        />

        <div className="relative z-10 hidden items-center gap-2 sm:flex">
          <span className="inline-block size-2 rounded-full bg-[#2F8F6F]" />
          <span className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#D7F0E6] uppercase drop-shadow-sm">
            Стало · 2027
          </span>
        </div>

        <div className="relative z-10 flex items-end justify-between gap-3 sm:ml-auto sm:block sm:max-w-xs sm:text-right">
          <div className="flex items-center gap-2 sm:hidden">
            <span className="inline-block size-2 rounded-full bg-[#2F8F6F]" />
            <span className="font-mono text-[10.5px] font-semibold tracking-[0.15em] text-[#D7F0E6] uppercase drop-shadow-sm">
              Стало · 2027
            </span>
          </div>

          <div className="font-mono text-[10px] tracking-[0.12em] text-[#D7F0E6] uppercase drop-shadow-sm sm:text-[11px]">
            Культурная столица · 55.17° N
          </div>
          <p className="mt-2 hidden font-display text-2xl leading-snug font-medium text-[#F7F5F0] drop-shadow-sm md:block">
            Вечерние огни города, набережная Миасса и живая карта горожан.
          </p>
        </div>
      </div>

      {/* Central Hairline Seam (horizontal on portrait mobile, vertical on desktop) */}
      <div
        ref={seamRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 z-20 h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent sm:inset-x-auto sm:inset-y-0 sm:top-0 sm:left-1/2 sm:h-auto sm:w-px sm:-translate-x-1/2 sm:translate-y-0 sm:bg-gradient-to-b"
      />

      {/* Central Architectural Seal + Kinetic TextPressure */}
      <div
        ref={centerRef}
        className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-3.5 text-center sm:px-5"
      >
        <div className="pointer-events-auto flex w-full max-w-[360px] flex-col items-center rounded-3xl border border-white/22 bg-[#031A29]/68 px-5 py-6 shadow-[0_32px_80px_-20px_rgba(0,0,0,0.65)] backdrop-blur-md sm:max-w-2xl sm:px-9 sm:py-9 lg:max-w-3xl lg:px-10 lg:py-10">
          <img
            src={`${import.meta.env.BASE_URL}images/logo.webp`}
            alt="Логотип проекта «Культурный Челябинск — 2027»"
            className="mb-2.5 h-12 w-auto object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)] sm:mb-3 sm:h-16"
          />

          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-mono text-[10px] font-medium tracking-[0.14em] text-[#F7F5F0] uppercase sm:mb-3.5 sm:px-3.5 sm:text-[11px] sm:tracking-[0.18em]">
            <span>Культурная столица России · 2027</span>
          </div>

          <TextPressure
            text="ЧЕЛЯБИНСК"
            as="h1"
            className="text-center text-[clamp(2.15rem,10.5vw,6rem)] font-bold text-[#F7F5F0] drop-shadow-[0_6px_28px_rgba(0,0,0,0.45)]"
            minWeight={320}
            maxWeight={920}
            minWidth={85}
            maxWidth={132}
          />

          <TextBlurReveal
            text="Две эпохи города на одной живой карте"
            as="p"
            className="mt-3 justify-center font-display text-lg font-medium text-[#EFECE3] sm:mt-4 sm:text-2xl"
          />

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 sm:mt-7">
            <button
              type="button"
              onClick={handleOpenMap}
              className="group inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-[#F7F5F0] px-6 py-3 text-sm font-bold text-[#031A29] shadow-[0_14px_34px_-10px_rgba(0,0,0,0.5)] transition-[background-color,transform] duration-200 hover:bg-white active:scale-[0.98] sm:px-7 sm:py-3.5"
            >
              <span>Открыть карту времени</span>
              <ArrowRight
                className="size-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </button>
          </div>

          <div className="mt-4 font-mono text-[10px] tracking-[0.12em] text-white/65 uppercase sm:mt-5 sm:text-[11px]">
            1903 · 1930 · 1960 · 1990 · 2027
          </div>
        </div>
      </div>
    </div>
  );
}

export default PortalIntro;
