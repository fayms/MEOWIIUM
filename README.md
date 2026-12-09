# MeowIIUM — Interactive 3D IIUM Campus Cat Map

An interactive 3D campus cat and feeding station atlas for **International Islamic University Malaysia (IIUM Gombak)** built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS v4**, **shadcn/ui**, **MapLibre GL JS + Three.js + OpenFreeMap**, and **Supabase**.

![IIUM Gombak Campus Reference](docs/preview.png)

## Features

- **Interactive 3D IIUM Gombak Atlas (MapLibre GL JS + Three.js + OpenFreeMap)**
  - Pre-mapped with IIUM Gombak cat feeding checkpoints (SHAS Mosque, Dar al-Hikmah Library, KICT Wakaf, KOE Canteen, AHAS KIRKHS / HS Cafe, KENMS Atrium, KAED Breezeway, ICC Plaza, Mahallah Ali, Mahallah Aminah, Mahallah Faruq, and AIKOL Foyer).
  - High-precision street-level navigation up to `zoom: 20.5` with crisp walkways, custom sculpted 3D `.glb` campus landmarks rendered on a flat campus ground plane via a code-split Three.js custom WebGL layer (with Draco decoding, zoom LOD, and **Performance / Balanced / Ultra** quality presets).
  - Switch between **Immersive 3D**, **Liberty 3D**, **Minimal**, and **Satellite** styles, plus **Daylight / Golden Hour / Night** atmosphere modes.
  - Admin-gated checkpoint creation, live coordinate relocation (**Move Checkpoint**), cat profile editing/deletion, and deletion via Supabase Auth (`app_metadata.role = "admin"`), with open community feeding check-ins (`Mark Fed & Stocked` / `Needs Refill`).
- **Beta Explorer Mode (Google + Telegram Login, Live GPS, 3D Avatar & Proximity Radar)**
  - Sign in via **Google OAuth** or **Telegram Login** (`/api/auth/telegram` with `HMAC-SHA256` verification) and choose between stylized procedural **Male** and **Female** 3D IIUM explorer avatars stored in `public.user_profiles`.
  - Requires browser GPS location access (`navigator.geolocation.watchPosition`) to unlock your 3D avatar walking on campus pathways, a 40m pulsing teal Three.js ground radar ring, smooth **Follow Me** chase-camera tracking, 40m geofenced one-tap checkpoint actions, and the 150m **Live Proximity Radar** panel (`NearbyCatsRadar`).
- **Expanded IIUM Pixel Sprites, Area Cat Index & Public Cat Photo Gallery**
  - Choose from **18 handcrafted IIUM pixel-art SVG cat sprites** (`public/sprites/*.svg`) when registering cats, with optional real photo uploads stored in Supabase `cat-photos` and displayed in each cat's **Cat Gallery** lightbox (`public.cat_photos`).
  - Browse the **Area Cat Index** grouped into collapsible zones (`Central Campus`, `Kulliyyah Zone`, `Mahallah Zone`).
- **Community Announcements Board (Radar)**
  - Post and filter **Missing Cat**, **New Cat**, **Up for Adoption**, and **Care / Refill Alert** notices, jump straight to checkpoints on the map, and mark notices as Found / Adopted / Resolved.
- **Hardened Supabase Backend (with Automatic Demo Fallback)**
  - Works out of the box in **Local Demo Mode** (`localStorage`) and switches seamlessly to live **Supabase Postgres + Storage** when `.env.local` is configured.
  - Includes table-level CHECK constraints, strict RLS for `cats`, `cat_photos`, `user_profiles`, and `checkpoints`, a `SECURITY DEFINER` feeding log trigger (`sync_checkpoint_on_feeding_log`), raster-only MIME restrictions (`image/jpeg`, `image/png`, `image/webp`), and strict HTTP security headers in `next.config.ts`.

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run the development server:
   ```bash
   npm run dev
   ```
3. Open [http://localhost:3000](http://localhost:3000).

## Connecting Supabase, Google OAuth & Telegram Login

1. Open your Supabase project's **SQL Editor** and run `supabase/schema.sql` (or apply `supabase/feature-update-migration.sql` and `supabase/beta-explorer-migration.sql` on an existing database).
2. (Optional) Run `supabase/seed.sql` to populate the starter IIUM Gombak checkpoints.
3. Copy `.env.local.example` to `.env.local` and fill in your credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
   TELEGRAM_BOT_TOKEN=123456789:your-telegram-bot-token
   NEXT_PUBLIC_TELEGRAM_BOT_USERNAME=your_meowiium_bot
   ```
4. **Google OAuth (Supabase Auth → Providers → Google):**
   - Enable the **Google** provider with your Google Cloud OAuth Client ID & Secret.
   - Under **Authentication → URL Configuration → Redirect URLs**, add `https://meowiium.vercel.app` (and `http://localhost:3000` for local dev).
5. **Telegram Login (@BotFather):**
   - Message `@BotFather` on Telegram and run `/setdomain` on your bot to link `meowiium.vercel.app`.
   - Ensure `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME`, `TELEGRAM_BOT_TOKEN`, and `SUPABASE_SERVICE_ROLE_KEY` are set in both `.env.local` and **Vercel → Project Settings → Environment Variables**.
6. Restart `npm run dev`. The status pill in the top-right header will switch to **Live DB**.

## Credits & Licenses

- **Source Code:** Licensed under the [MIT License](LICENSE).
- **Map Data & Campus Geometries:** Map data, roads, rivers, lakes, tree polygons, and building footprints used in `src/lib/iium-osm-geometries.ts` and the interactive basemap are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/).
- **Vector Tiles & Imagery:** Vector map tiles provided by [OpenFreeMap](https://openfreemap.org); optional satellite imagery © Esri, Maxar, Earthstar Geographics.
- **3D IIUM Landmark Models (`public/models/*.glb`):** Original procedural 3D architectural models generated by the project's custom Blender/Python scripts in `scripts/build_iium_landmarks.py`, `scripts/build_iium_landmarks_batch2.py`, and `scripts/build_iium_sports.py`.
- **Pixel-Art Cat Sprites (`public/sprites/*.svg`):** Original 16×16 handcrafted cat coat sprites created specifically for MEOWIIUM.
- **User-Uploaded Photos:** Remain the property of their respective uploaders, licensed for public display and pixel-avatar generation within MEOWIIUM upon submission.
