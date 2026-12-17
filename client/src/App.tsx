import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { MotionConfig } from "motion/react";
import { Calendar, Heart, Map as MapIcon, Route as RouteIcon } from "lucide-react";
import type { LayerKey, Place, User } from "./types";
import { api } from "./api";
import { AppContext, useApp, type AppState, type WaveOrigin } from "./context";
import { LocalStorage, showToast } from "./utils";
import { StaggeredMenu } from "./components/layout/StaggeredMenu";
import { PortalIntro } from "./components/PortalIntro";
import { LiquidGlassTabBar, type TabBarItem } from "./components/ui/LiquidGlassTabBar";
import { MapPage } from "./pages/MapPage";
import "./styles.css";

// Code-split secondary routes and heavy modals so initial map boot stays lean on low-end devices
const AfishaPage = lazy(() =>
  import("./pages/AfishaPage").then((m) => ({ default: m.AfishaPage }))
);
const RoutesPage = lazy(() =>
  import("./pages/RoutesPage").then((m) => ({ default: m.RoutesPage }))
);
const FavoritesPage = lazy(() =>
  import("./pages/FavoritesPage").then((m) => ({ default: m.FavoritesPage }))
);
const MyPlacesPage = lazy(() =>
  import("./pages/MyPlacesPage").then((m) => ({ default: m.MyPlacesPage }))
);
const LoginModal = lazy(() =>
  import("./components/LoginModal").then((m) => ({ default: m.LoginModal }))
);
const PlaceModal = lazy(() =>
  import("./components/PlaceModal").then((m) => ({ default: m.PlaceModal }))
);

interface EraWaveState {
  id: number;
  x: string;
  y: string;
  era: LayerKey;
}

export function App() {
  const [eraWave, setEraWave] = useState<EraWaveState | null>(null);
  const [portalReplayToken, setPortalReplayToken] = useState(0);
  const waveTimeoutRef = useRef<number | null>(null);

  const triggerEraWave = useCallback((era: LayerKey, origin?: WaveOrigin) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (waveTimeoutRef.current) window.clearTimeout(waveTimeoutRef.current);
    setEraWave({
      id: Date.now(),
      x: origin ? `${Math.round(origin.x)}px` : "50%",
      y: origin ? `${Math.round(origin.y)}px` : "86%",
      era,
    });
    waveTimeoutRef.current = window.setTimeout(() => {
      setEraWave(null);
    }, 700);
  }, []);

  useEffect(() => {
    return () => {
      if (waveTimeoutRef.current) window.clearTimeout(waveTimeoutRef.current);
    };
  }, []);

  const replayPortal = useCallback(() => {
    setPortalReplayToken((t) => t + 1);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <AppProvider onEraWave={triggerEraWave} onReplayPortal={replayPortal}>
        <Shell eraWave={eraWave} portalReplayToken={portalReplayToken} />
      </AppProvider>
    </MotionConfig>
  );
}

function AppProvider({
  children,
  onEraWave,
  onReplayPortal,
}: {
  children: React.ReactNode;
  onEraWave: (era: LayerKey, origin?: WaveOrigin) => void;
  onReplayPortal: () => void;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [currentPage, setCurrentPage] = useState("map");
  const [currentLayer, setCurrentLayer] = useState<LayerKey>("today");
  const currentLayerRef = useRef<LayerKey>("today");
  const [activeYear, setActiveYearState] = useState<number>(2027);
  const [currentPlaceId, setCurrentPlaceId] = useState<string | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [authModal, setAuthModal] = useState<"login" | "register" | null>(null);
  const [placeModalOpen, setPlaceModalOpen] = useState(false);
  const [editingPlace, setEditingPlace] = useState<Place | null>(null);
  const [activeFilter, setActiveFilter] = useState("all");
  const [focusPlace, setFocusPlace] = useState<{
    id: string;
    coords: [number, number];
  } | null>(null);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    document.documentElement.dataset.era = currentLayer;
    return () => {
      delete document.documentElement.dataset.era;
    };
  }, [currentLayer]);

  const navigateTo = useCallback(
    (page: string) => {
      setCurrentPage(page);
      const path = page === "map" ? "/" : `/${page}`;
      if (location.pathname !== path) navigate(path);
    },
    [location.pathname, navigate]
  );

  useEffect(() => {
    const path = location.pathname === "/" ? "map" : location.pathname.replace("/", "");
    setCurrentPage(path);
  }, [location.pathname]);

  useEffect(() => {
    (async () => {
      const result = await api.auth.me();
      if (result.ok && result.data.user) setUser(result.data.user);
    })();
  }, []);

  const loadPlaces = useCallback(
    async (filter: string = activeFilter) => {
      const category = filter === "all" ? null : filter;
      const result = await api.places.getAll(category, null);
      if (result.ok) setPlaces(result.data);
    },
    [activeFilter]
  );

  const reloadPlaces = useCallback(() => {
    void loadPlaces();
  }, [loadPlaces]);

  const loadFavorites = useCallback(async () => {
    if (user) {
      const result = await api.favorites.getAll();
      if (result.ok) setFavorites(result.data.map((r) => r.place_id));
    } else {
      setFavorites(LocalStorage.get<string[]>("favorites", []) ?? []);
    }
  }, [user]);

  useEffect(() => {
    void loadPlaces(activeFilter);
  }, [loadPlaces, activeFilter, user]);

  useEffect(() => {
    void loadFavorites();
  }, [loadFavorites]);

  const setLayer = useCallback(
    (layer: LayerKey, origin?: WaveOrigin) => {
      if (currentLayerRef.current !== layer) {
        currentLayerRef.current = layer;
        onEraWave(layer, origin);
      }
      setCurrentLayer(layer);
      setActiveYearState((prevYear) => {
        if (layer === "today") return 2027;
        return prevYear === 2027 ? 1903 : prevYear;
      });
    },
    [onEraWave]
  );

  const setActiveYear = useCallback(
    (year: number, origin?: WaveOrigin) => {
      const nextLayer: LayerKey = year >= 2020 ? "today" : "history";
      setActiveYearState(year);
      if (currentLayerRef.current !== nextLayer) {
        currentLayerRef.current = nextLayer;
        onEraWave(nextLayer, origin);
      }
      setCurrentLayer(nextLayer);
    },
    [onEraWave]
  );

  const selectPlace = useCallback((placeId: string | null) => {
    setCurrentPlaceId(placeId);
  }, []);

  const openAuthModal = useCallback(
    (type: "login" | "register") => setAuthModal(type),
    []
  );

  const openPlaceModal = useCallback((place: Place | null = null) => {
    setEditingPlace(place);
    setPlaceModalOpen(true);
  }, []);

  const closePlaceModal = useCallback(() => {
    setPlaceModalOpen(false);
    setEditingPlace(null);
  }, []);

  const showPlaceOnMap = useCallback(
    (placeId: string) => {
      const place = places.find((p) => p.id === placeId);
      setCurrentPlaceId(placeId);
      if (place) setFocusPlace({ id: placeId, coords: place.coords });
      navigateTo("map");
    },
    [navigateTo, places]
  );

  const toggleFavorite = useCallback(
    async (placeId: string) => {
      const isFavorite = favorites.includes(placeId);
      if (user) {
        if (isFavorite) await api.favorites.remove(placeId);
        else await api.favorites.add(placeId);
      }
      const next = isFavorite
        ? favorites.filter((id) => id !== placeId)
        : [...favorites, placeId];
      setFavorites(next);
      if (!user) LocalStorage.set("favorites", next);
      showToast(isFavorite ? "Удалено из избранного" : "Добавлено в избранное");
    },
    [favorites, user]
  );

  const setFilter = useCallback((filter: string) => {
    setActiveFilter(filter);
  }, []);

  const value = useMemo<AppState>(
    () => ({
      user,
      setUser,
      currentPage,
      navigateTo,
      currentLayer,
      setLayer,
      activeYear,
      setActiveYear,
      replayPortal: onReplayPortal,
      currentPlaceId,
      selectPlace,
      openAuthModal,
      openPlaceModal,
      closePlaceModal,
      showPlaceOnMap,
      places,
      favorites,
      toggleFavorite,
      reloadPlaces,
      activeFilter,
      setFilter,
      focusPlace,
      setFocusPlace,
    }),
    [
      user,
      currentPage,
      navigateTo,
      currentLayer,
      setLayer,
      activeYear,
      setActiveYear,
      onReplayPortal,
      currentPlaceId,
      selectPlace,
      openAuthModal,
      openPlaceModal,
      closePlaceModal,
      showPlaceOnMap,
      places,
      favorites,
      toggleFavorite,
      reloadPlaces,
      activeFilter,
      setFilter,
      focusPlace,
      setFocusPlace,
    ]
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      {authModal && (
        <Suspense fallback={null}>
          <LoginModal
            type={authModal}
            onClose={() => setAuthModal(null)}
            onSuccess={(u) => {
              setUser(u);
              setAuthModal(null);
              showToast("Вы успешно вошли в систему");
            }}
            onSwitch={(t) => setAuthModal(t)}
          />
        </Suspense>
      )}
      {placeModalOpen && (
        <Suspense fallback={null}>
          <PlaceModal
            open={placeModalOpen}
            place={editingPlace}
            onClose={closePlaceModal}
            onSaved={() => {
              closePlaceModal();
              void loadPlaces();
            }}
            onDeleted={() => {
              closePlaceModal();
              void loadPlaces();
            }}
          />
        </Suspense>
      )}
    </AppContext.Provider>
  );
}

function Shell({
  eraWave,
  portalReplayToken,
}: {
  eraWave: EraWaveState | null;
  portalReplayToken: number;
}) {
  const { currentPage, navigateTo, currentLayer, favorites } = useApp();
  const isHistory = currentLayer === "history";

  const dockItems = useMemo<TabBarItem[]>(
    () => [
      { id: "map", label: "Карта", href: "/", icon: <MapIcon /> },
      { id: "afisha", label: "Афиша", href: "/afisha", icon: <Calendar /> },
      { id: "routes", label: "Маршруты", href: "/routes", icon: <RouteIcon /> },
      {
        id: "favorites",
        label: "Избранное",
        href: "/favorites",
        icon: <Heart />,
        badge: favorites.length > 0 ? String(favorites.length) : undefined,
      },
    ],
    [favorites.length]
  );

  const activeDockId = dockItems.some((item) => item.id === currentPage)
    ? currentPage
    : undefined;

  return (
    <div className="app-shell" data-era={currentLayer}>
      {/* Lightweight archival vignette — mounted only in History era */}
      {isHistory && <div className="archive-grain-overlay" aria-hidden="true" />}

      {/* GPU-composited circular Time-Wave Ripple on Era Switch */}
      {eraWave && (
        <div
          key={eraWave.id}
          aria-hidden="true"
          className="era-wave-ripple"
          style={
            {
              "--wave-x": eraWave.x,
              "--wave-y": eraWave.y,
              background:
                eraWave.era === "history"
                  ? "radial-gradient(circle, rgba(166,124,82,0.52) 0%, rgba(181,74,53,0.34) 55%, rgba(245,241,230,0.18) 100%)"
                  : "radial-gradient(circle, rgba(47,143,111,0.45) 0%, rgba(3,26,41,0.22) 55%, rgba(247,245,240,0.12) 100%)",
            } as CSSProperties
          }
        />
      )}

      {/* Superdesign Architectural Portal Intro */}
      <PortalIntro replayToken={portalReplayToken} />

      {/* Superdesign Floating Brand + StaggeredMenu Drawer */}
      <StaggeredMenu />

      {/* Active Page Content (secondary routes code-split via Suspense) */}
      <Suspense fallback={<div className="flex-1 bg-background" />}>
        <Routes>
          <Route path="/" element={<MapPage />} />
          <Route path="/afisha" element={<AfishaPage />} />
          <Route path="/routes" element={<RoutesPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="/my-places" element={<MyPlacesPage />} />
        </Routes>
      </Suspense>

      {/* 21st.dev Liquid Glass Bottom Navigation Dock (distortion=0 for smooth low-end GPU FPS) */}
      <LiquidGlassTabBar
        items={dockItems}
        activeId={activeDockId}
        placement="fixed"
        accent={isHistory ? "#B54A35" : "#2F8F6F"}
        onAccent="#FFFFFF"
        glass={{
          blur: 10,
          opacity: 0.84,
          saturation: 1.4,
          distortion: 0,
          tint: isHistory ? "#FFFCF5" : "#FFFFFF",
        }}
        onNavigate={(item, event) => {
          event.preventDefault();
          navigateTo(item.id);
        }}
      />
    </div>
  );
}
