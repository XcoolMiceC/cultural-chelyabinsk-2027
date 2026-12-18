# Культурный Челябинск — 2027

Интерактивный веб-портал и «живая карта времени» культурной жизни Челябинска, объединяющая две эпохи города: **«Сегодня · 2027»** и **«Что было раньше · 1903–1990»**.

🌐 **Демо на GitHub Pages:** [https://xcoolmicec.github.io/cultural-chelyabinsk-2027/](https://xcoolmicec.github.io/cultural-chelyabinsk-2027/)

## Ключевые возможности

- **Двойная музейная тема (21st.dev)** — плавный морфинг между палитрой *432 Editorial × Sage Cream* (`2027`) и архивной *Vintage Paper* (`1903–1990`) с круговой волной времени, сепией карты и виньеткой.
- **Портал входа (`PortalIntro`)** — раздвижные створки двух эпох (`1903 Народный дом` / `2027 Культурная столица`) с кинетическим заголовком `TextPressure` (`Roboto Flex`).
- **Полноэкранная Яндекс.Карта** — все 7 кастомных SVG-маркеров, сворачиваемый левый остров поиска/фильтров с `GradualBlur`, правая плавающая карточка с интерактивным слайдером сравнения фото **«Тогда / Сейчас» (`ImageCompare`)** и телеметрия координат.
- **Адаптивная верхняя навигация (`StaggeredMenu`)** — прямые разделы на ПК (`Карта · Афиша · Маршруты · Избранное`), выдвижное меню на мобильных и планшетах без нижнего бара.
- **Авторизация JWT + HttpOnly Cookies + CSRF** — короткоживущий `access_token` (15 мин) + `refresh_token` (14 дней) с ротацией и отзывом в SQLite (`refresh_tokens`), double-submit `csrf_token` и бесшовное автообновление на `401`.
- **Админ-панель (`/admin`)** — единая дизайн-система портала, брендовый вход, дашборд с KPI и управлением активными JWT-сессиями, адаптивные списки для ПК и смартфонов.
  - Локальный аккаунт администратора по умолчанию (создаётся автоматически, если в БД нет админов; можно переопределить через `ADMIN_EMAIL` / `ADMIN_PASSWORD`): `admin@chelyabinsk2027.ru` / `admin12345`.
- **Story-Drawer («Читать историю»)** — редакционный разбор места с пресетами слайдера, 3D-паспортом (`TiltedCard`) и стопкой архивных открыток (`InteractiveCardStack`).
- **Маршрут на карте** — живая линия `Polyline` поверх Яндекс.Карты и вертикальная нить остановок (`ScrollJourneyLine`).
- **Mobile-First** — адаптив без ограничений по ширине и свайпаемый **Mobile Bottom Sheet**.
- **3-шаговый мастер создания метки (`PlaceModal`)** — выбор точки на мини-карте с автоопределением адреса (Nominatim), выбор из 7 категорий и drag-and-drop загрузка фото обеих эпох с мгновенным превью.

## Стек

- **Frontend:** React 18, TypeScript, Vite 5, Tailwind CSS v4, Motion (`motion/react`), GSAP, Lucide React, `@pbe/react-yandex-maps`
- **Backend (локально):** Node.js 22+ (`node:sqlite`), Express, JWT (`cookie-parser`, `bcryptjs`)
- **UI & Motion компоненты:** 21st.dev (`ImageCompare`, `LiquidGlassTabBar`, темы `432 Editorial` / `Sage Cream` / `Vintage Paper`), Superdesign (`TextPressure`, `TextBlurReveal`, `StaggeredMenu`, `GradualBlur`, `TiltedCard`, `InteractiveCardStack`, `EraTimelineScrubber`, `ScrollJourneyLine`)

## Локальный запуск (Full-Stack с API и SQLite)

Требуется Node.js 22.5+ (используется встроенный `node:sqlite`).

```bash
npm install
cd client && npm install && cd ..
node dev.mjs
```

- Клиент Vite: `http://localhost:5173`
- API сервер Express + SQLite: `http://localhost:3000`

## Сборка для GitHub Pages

Репозиторий настроен на автоматический деплой через GitHub Actions ([deploy-pages.yml](.github/workflows/deploy-pages.yml)). В статической сборке (`VITE_STATIC_DEMO=true`) автоматически активируется автономный слой данных (4 системных культурных объекта и маршрут), чтобы карта, слайдер эпох, маршруты и истории работали прямо на GitHub Pages без серверного бэкенда.
