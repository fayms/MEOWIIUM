# MeowIIUM — Interactive IIUM Campus Cat Map

An interactive campus cat atlas for **International Islamic University Malaysia (IIUM Gombak)** built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS v4**, **shadcn/ui**, **MapLibre GL JS + OpenFreeMap**, and **Supabase**.

## Features

- **Interactive IIUM Gombak Map (MapLibre GL JS + OpenFreeMap)**
  - Pre-mapped with 12 real IIUM Gombak checkpoints (SHAS Mosque, Dar al-Hikmah Library, KICT Wakaf, KOE Canteen, AHAS KIRKHS / HS Cafe, KENMS Atrium, KAED Breezeway, ICC Plaza, Mahallah Ali, Mahallah Aminah, Mahallah Faruq, and AIKOL Foyer).
  - Switch between **Liberty 3D**, **Bright**, and **Minimal** OpenFreeMap styles with zero API keys required.
  - Drop custom feeding checkpoints anywhere on campus with **Pin Spot**.
  - Live feeding bowl status (`Stocked`, `Running Low`, `Needs Refill`) with quick one-click feeding check-ins.
- **Upload Cat Photo → Pixel-Art Avatar Studio + Cat Inquiry**
  - Upload any cat photo and convert it client-side into a crisp **16×16**, **24×24**, or **32×32** pixelated RPG avatar.
  - Choose from adaptive **Auto Fur**, **Cozy Campus**, **Pastel**, **GameBoy**, or **Crisp** palettes, portrait frames, and face zoom/pan framing.
  - Inquire full cat details: name, checkpoint, coat pattern, gender, age group, TNR ear-tip status, friendliness rating, personality traits, favorite food, and health notes.
- **Community Announcements Board**
  - Post and filter **Missing Cat**, **New Cat**, **Up for Adoption**, and **Care / Refill Alert** notices.
  - Link announcements to existing cat profiles & checkpoints, jump directly to checkpoints on the map, and mark alerts as Found / Adopted / Resolved.
- **Supabase Database & Storage (with Automatic Demo Fallback)**
  - Works immediately out of the box in **Local Demo Mode** (`localStorage`).
  - Automatically switches to live **Supabase Postgres + Storage** as soon as `.env.local` is configured.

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

## Connecting Supabase

1. Open your Supabase project's **SQL Editor** and run `supabase/schema.sql`.
2. (Optional) Run `supabase/seed.sql` to populate the 12 IIUM Gombak checkpoints.
3. Copy `.env.local.example` to `.env.local` and fill in your credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
4. Restart `npm run dev`. The status badge in the top-right header will switch to **Supabase**.
