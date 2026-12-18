import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  Calendar,
  Clock,
  Heart,
  LogIn,
  LogOut,
  Map as MapIcon,
  MapPinPlus,
  Route as RouteIcon,
  Shield,
  Sparkles,
  UserPlus,
  Bookmark,
} from "lucide-react";
import { useApp } from "@/context";
import { api } from "@/api";
import { showToast } from "@/utils";

/**
 * Superdesign StaggeredMenu — replaces the old solid 68px Topbar.
 * Floating brand monogram (top-left) + precision GSAP StaggeredMenu button & layered drawer (top-right).
 * Fixed exact h-4 (16px) label clip and 0->45deg icon rotation so zero text leaks or flattens.
 */
export function StaggeredMenu() {
  const {
    user,
    setUser,
    currentPage,
    navigateTo,
    currentLayer,
    setLayer,
    openAuthModal,
    openPlaceModal,
    favorites,
    replayPortal,
  } = useApp();

  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  const busyRef = useRef(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const preLayersRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const iconRef = useRef<HTMLSpanElement>(null);
  const textInnerRef = useRef<HTMLSpanElement>(null);

  const isHistory = currentLayer === "history";
  const layerColors = isHistory
    ? ["#4A3F35", "#B54A35"]
    : ["#031A29", "#2F8F6F"];

  useLayoutEffect(() => {
    const panel = panelRef.current;
    const preLayers = preLayersRef.current
      ? Array.from(preLayersRef.current.children)
      : [];
    if (panel) gsap.set(panel, { xPercent: 105 });
    if (preLayers.length) gsap.set(preLayers, { xPercent: 105 });
    if (backdropRef.current) gsap.set(backdropRef.current, { opacity: 0, pointerEvents: "none" });
    if (iconRef.current) gsap.set(iconRef.current, { rotate: 0 });
    if (textInnerRef.current) gsap.set(textInnerRef.current, { y: 0 });
  }, []);

  const playOpen = useCallback(() => {
    const panel = panelRef.current;
    const preLayers = preLayersRef.current
      ? Array.from(preLayersRef.current.children)
      : [];
    if (!panel) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const items = panel.querySelectorAll<HTMLElement>("[data-sm-item]");

    if (reduced) {
      gsap.set(backdropRef.current, { opacity: 1, pointerEvents: "auto" });
      gsap.set([...preLayers, panel], { xPercent: 0 });
      gsap.set(items, { opacity: 1, y: 0 });
      gsap.set(iconRef.current, { rotate: 45 });
      gsap.set(textInnerRef.current, { y: -16 });
      busyRef.current = false;
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        busyRef.current = false;
      },
    });

    gsap.set(items, { opacity: 0, y: 20 });

    tl.to(backdropRef.current, {
      opacity: 1,
      pointerEvents: "auto",
      duration: 0.3,
      ease: "power2.out",
    })
      .to(
        preLayers,
        {
          xPercent: 0,
          duration: 0.45,
          stagger: 0.06,
          ease: "power4.out",
        },
        "<"
      )
      .to(
        panel,
        {
          xPercent: 0,
          duration: 0.52,
          ease: "power4.out",
        },
        "-=0.32"
      )
      .to(
        items,
        {
          opacity: 1,
          y: 0,
          duration: 0.42,
          stagger: 0.045,
          ease: "power3.out",
        },
        "-=0.28"
      )
      .to(
        iconRef.current,
        {
          rotate: 45,
          duration: 0.36,
          ease: "power3.out",
        },
        0
      )
      .to(
        textInnerRef.current,
        {
          y: -16,
          duration: 0.34,
          ease: "power3.out",
        },
        0
      );
  }, []);

  const playClose = useCallback(() => {
    const panel = panelRef.current;
    const preLayers = preLayersRef.current
      ? Array.from(preLayersRef.current.children)
      : [];
    if (!panel) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      gsap.set(backdropRef.current, { opacity: 0, pointerEvents: "none" });
      gsap.set([panel, ...preLayers], { xPercent: 105 });
      gsap.set(iconRef.current, { rotate: 0 });
      gsap.set(textInnerRef.current, { y: 0 });
      busyRef.current = false;
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        busyRef.current = false;
      },
    });

    tl.to([panel, ...preLayers.reverse()], {
      xPercent: 105,
      duration: 0.38,
      stagger: 0.04,
      ease: "power3.in",
    })
      .to(
        backdropRef.current,
        {
          opacity: 0,
          pointerEvents: "none",
          duration: 0.25,
          ease: "power2.in",
        },
        "-=0.22"
      )
      .to(
        iconRef.current,
        {
          rotate: 0,
          duration: 0.3,
          ease: "power3.out",
        },
        0
      )
      .to(
        textInnerRef.current,
        {
          y: 0,
          duration: 0.3,
          ease: "power3.out",
        },
        0
      );
  }, []);

  const closeMenu = useCallback(() => {
    if (!openRef.current) return;
    openRef.current = false;
    setOpen(false);
    busyRef.current = true;
    playClose();
  }, [playClose]);

  const toggleMenu = useCallback(() => {
    if (busyRef.current) return;
    busyRef.current = true;
    const next = !openRef.current;
    openRef.current = next;
    setOpen(next);
    if (next) playOpen();
    else playClose();
  }, [playOpen, playClose]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, closeMenu]);

  const handleLogout = async () => {
    await api.auth.logout();
    setUser(null);
    closeMenu();
    showToast("Вы вышли из аккаунта");
  };

  const navItems = [
    { id: "map", num: "01", label: "Карта времени", icon: MapIcon },
    { id: "afisha", num: "02", label: "Афиша 2027", icon: Calendar },
    { id: "routes", num: "03", label: "Маршруты", icon: RouteIcon },
    {
      id: "favorites",
      num: "04",
      label: favorites.length > 0 ? `Избранное (${favorites.length})` : "Избранное",
      icon: Heart,
    },
    ...(user
      ? [{ id: "my-places", num: "05", label: "Мои метки", icon: Bookmark }]
      : []),
  ];

  return (
    <>
      {/* Top-Left Floating Museum Brand Monogram */}
      <div className="pointer-events-none fixed top-3.5 left-3.5 z-50 flex items-center gap-2 sm:top-4 sm:left-4">
        <button
          type="button"
          onClick={() => navigateTo("map")}
          className="pointer-events-auto group inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-border bg-card/92 py-1.5 pr-3.5 pl-2 text-left shadow-[0_12px_30px_-10px_rgba(3,26,41,0.24)] backdrop-blur-[8px] transition-colors hover:border-foreground/40"
        >
          <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border border-border/80 bg-[#FFFCF5] p-1 shadow-xs">
            <img
              src={`${import.meta.env.BASE_URL}images/logo.webp`}
              alt=""
              className="size-full object-contain"
            />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-display text-[17px] font-bold tracking-tight text-foreground sm:text-[18px]">
              Культурный Челябинск
            </span>
            <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              {isHistory ? "Архив · 1903–1990" : "Столица · 2027"}
            </span>
          </span>
        </button>
      </div>

      {/* Top-Right Floating Controls: Quick Add Pin + StaggeredMenu Trigger */}
      <div className="pointer-events-none fixed top-3.5 right-3.5 z-[72] flex items-center gap-2 sm:top-4 sm:right-4">
        <button
          type="button"
          onClick={() => openPlaceModal(null)}
          title="Добавить свою метку на карту"
          className="pointer-events-auto hidden cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card/92 px-3.5 py-2.5 text-xs font-semibold text-foreground shadow-[0_12px_28px_-10px_rgba(3,26,41,0.22)] backdrop-blur-[8px] transition-colors hover:border-foreground/50 hover:bg-card sm:inline-flex"
        >
          <MapPinPlus className="size-3.5 text-[var(--accent)]" aria-hidden="true" />
          <span>Поставить метку</span>
        </button>

        <button
          type="button"
          onClick={toggleMenu}
          aria-expanded={open}
          aria-controls="staggered-menu-drawer"
          aria-label={open ? "Закрыть меню" : "Открыть меню"}
          className="pointer-events-auto inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-white/15 bg-primary px-4 py-2.5 text-primary-foreground shadow-[0_14px_32px_-8px_rgba(3,26,41,0.42)] transition-transform active:scale-95"
        >
          {/* Exact 16px height clip matching each 16px span -> zero text peeking */}
          <span className="relative block h-4 overflow-hidden text-[11px] font-bold tracking-[0.12em] uppercase">
            <span ref={textInnerRef} className="flex flex-col">
              <span className="block h-4 leading-4">Меню</span>
              <span className="block h-4 leading-4">Закрыть</span>
            </span>
          </span>

          {/* Crisp + icon rotating 0 -> 45deg */}
          <span
            ref={iconRef}
            aria-hidden="true"
            className="relative inline-flex size-3.5 items-center justify-center"
          >
            <span className="absolute h-[1.75px] w-3.5 rounded-full bg-current" />
            <span className="absolute h-3.5 w-[1.75px] rounded-full bg-current" />
          </span>
        </button>
      </div>

      {/* Backdrop Scrim */}
      <div
        ref={backdropRef}
        onClick={closeMenu}
        aria-hidden="true"
        className="fixed inset-0 z-[68] bg-[#031A29]/45 backdrop-blur-[3px]"
      />

      {/* GSAP Pre-Staggered Underlayers */}
      <div
        ref={preLayersRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-y-0 right-0 z-[69] w-full max-w-[420px] overflow-hidden"
      >
        {layerColors.map((color, idx) => (
          <div
            key={idx}
            className="absolute inset-0"
            style={{ backgroundColor: color }}
          />
        ))}
      </div>

      {/* Main Drawer Panel */}
      <aside
        id="staggered-menu-drawer"
        ref={panelRef}
        aria-hidden={!open}
        className="fixed inset-y-0 right-0 z-[70] flex w-full max-w-[420px] flex-col justify-between overflow-y-auto border-l border-border bg-background px-6 pt-20 pb-8 text-foreground shadow-2xl sm:px-8"
      >
        <div>
          <div
            data-sm-item
            className="mb-3 font-mono text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase"
          >
            Навигация портала
          </div>

          <nav className="flex flex-col gap-1" aria-label="Меню разделов">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-sm-item
                  onClick={() => {
                    navigateTo(item.id);
                    closeMenu();
                  }}
                  className={`group flex cursor-pointer items-center justify-between rounded-2xl px-3.5 py-3 text-left transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-muted"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={`font-mono text-xs font-semibold ${
                        active ? "text-primary-foreground/75" : "text-[var(--accent)]"
                      }`}
                    >
                      {item.num}
                    </span>
                    <span className="font-display text-2xl font-semibold tracking-tight sm:text-[26px]">
                      {item.label}
                    </span>
                  </span>
                  <Icon
                    className={`size-4.5 transition-transform duration-200 group-hover:translate-x-0.5 ${
                      active ? "opacity-100" : "opacity-55"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </nav>

          {/* Interactive Actions */}
          <div data-sm-item className="mt-6 border-t border-border pt-5">
            <div className="mb-3 font-mono text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Инструменты времени
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setLayer(isHistory ? "today" : "history", {
                    x: rect.left + rect.width / 2,
                    y: rect.top + rect.height / 2,
                  });
                }}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-left text-sm font-semibold text-foreground transition-colors hover:border-foreground/40"
              >
                <span className="flex items-center gap-2.5">
                  <Clock className="size-4 text-[var(--accent)]" aria-hidden="true" />
                  <span>
                    {isHistory ? "Вернуться в 2027 · Сегодня" : "Перейти в архив 1903–1990"}
                  </span>
                </span>
                <span
                  className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold text-white"
                  style={{ backgroundColor: isHistory ? "#2F8F6F" : "#B54A35" }}
                >
                  {isHistory ? "2027" : "1903"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  openPlaceModal(null);
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-card px-4 py-3 text-left text-sm font-semibold text-foreground transition-colors hover:border-foreground/40"
              >
                <MapPinPlus className="size-4 text-[var(--accent)]" aria-hidden="true" />
                <span>Добавить культурную метку</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  replayPortal();
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-card px-4 py-3 text-left text-sm font-semibold text-foreground transition-colors hover:border-foreground/40"
              >
                <Sparkles className="size-4 text-[var(--sepia)]" aria-hidden="true" />
                <span>Показать портал входа</span>
              </button>
            </div>
          </div>
        </div>

        {/* Account Footer */}
        <div data-sm-item className="mt-8 border-t border-border pt-5">
          {user ? (
            <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-foreground">
                    {user.name}
                  </div>
                  <div className="truncate font-mono text-[11px] text-muted-foreground">
                    {user.email}
                  </div>
                </div>
                {(user.role === "admin" || user.role === "moderator") && (
                  <a
                    href="/admin"
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-2.5 py-1 font-mono text-[10px] font-semibold text-primary-foreground no-underline"
                  >
                    <Shield className="size-3" aria-hidden="true" />
                    <span>Админ</span>
                  </a>
                )}
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-muted/70 px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-foreground/40"
              >
                <LogOut className="size-3.5" aria-hidden="true" />
                <span>Выйти из аккаунта</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  openAuthModal("login");
                }}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-foreground"
              >
                <LogIn className="size-4" aria-hidden="true" />
                <span>Войти</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  openAuthModal("register");
                }}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
              >
                <UserPlus className="size-4" aria-hidden="true" />
                <span>Регистрация</span>
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

export default StaggeredMenu;
