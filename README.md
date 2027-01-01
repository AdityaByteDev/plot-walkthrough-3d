# 38' × 115' Verdant Hub — Interactive 3D Architectural Walkthrough

A custom master-planned, playable 3D walkthrough built with **Three.js**, **Vanilla ES Modules**, and **Vite** in accurate 1:1 metric scale (`1 ft = 0.3048 m`: `11.58 m` wide × `35.05 m` deep, `3.81 m` floor-to-floor).

## Redesign Highlights
- **Wide `12.5 ft` (`3.81 m`) Unobstructed Drive-In Lane** running straight from the National Highway through to the rear Customer Parking Court—zero pillars inside the lane.
- **3 Spacious `8 ft` EV Charging Bays** (2 parked 3D EVs + 1 open bay) with DC fast-charge pedestals offset cleanly beside each bay so the Customer Washroom entrance stays wide open.
- **Ground-Floor Customer Washroom (`WC`)** dedicated for EV & Car Wash customers, tiled with marble vanity, ceramic sink, backlit mirror, hand dryer, and 2 WC stalls.
- **Dedicated Customer Parking & Turning Court (`61′–86′`)** with 3 full-size `P` bays (2 parked customer cars + 1 open bay), yellow wheel stops, crosswalk into the garden, and turning apron.
- **Custom Architectural CAD-Style Minimap** (`src/ui/minimap.js`) with blueprint grid, footage markers, color-coded zones, icons, live player dot & facing FOV cone.
- **First-Floor Restaurant (`54` indoor seats + `24` pergola terrace seats)** with panoramic windows, commercial kitchen w/ prep island & pass-through, restrooms, rooftop solar panels & draped festoon string lights.

## Modular Structure

```text
src/
├── main.js
├── styles.css
├── scene/       (config.js, collision.js, createScene.js, environment.js)
├── materials/   (pbrMaterials.js)
├── structures/  (evZone.js, carWash.js, parking.js, garden.js, restaurant.js)
├── player/      (controls.js)
└── ui/          (minimap.js)
```

## Run Locally

```bash
npm install
npm run dev
npm run build
```

## Hotkeys
- `WASD` / `Arrows` Move • `Shift` Sprint • `Space` Jump • `Mouse` Look / Drag
- `1` EV Plaza • `2` Car Wash • `3` Parking • `4` Garden • `5` Restaurant • `6` Terrace
- `V` Camera Mode (`1P / 3P / Orbit`) • `F` Toggle Car Wash Spray • `L` Lighting (`Day / Golden / Dusk`) • `B` Bloom • `H` Hide HUD
