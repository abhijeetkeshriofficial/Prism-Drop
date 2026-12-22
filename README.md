# Prism Drop

A fast, tactile 2D jewel block puzzle game built for mobile and web. Place faceted gem blocks on an 8×8 board, chain multi-line combo clears, ignite **Prism Fever (×2)**, crack frosted tiles in Adventure levels, and unlock board themes and power-ups.

---

## Features

- **Two Game Modes**
  - **Classic Endless** — Strategic high-score play with dynamic mercy dealing early on and escalating challenge over time.
  - **Adventure Levels** — Progressive levels with jewel collection targets, score goals, frosted tile clearing, star ratings, and coin/gem rewards.
- **High-FPS Canvas Engine**
  - Dedicated 60/120fps high-DPI Canvas 2D renderer isolated from React re-renders.
  - **Mobile thumb-offset drag** so your finger never covers the piece while dragging on touchscreens.
  - Live placement ghost preview and glowing **pre-clear line highlights** before you drop.
  - Pooled particle shatter bursts, expanding shockwaves, Prism Beam laser sweeps, hitstop frames, and decaying screen shake.
  - **Color-blind accessible** tiles: all 7 gem colors carry distinct engraved geometric symbols (diamond, hex, star, drop, triangle, circle, crown).
- **Power-Up Boosters**
  - **Hammer** — Shatter any single occupied gem tile.
  - **Prism Beam** — Clear an entire row and column at once.
  - **Shuffle** — Deal 3 fresh, guaranteed-playable pieces.
- **Procedural Web Audio**
  - Synthesized pickup clicks, combo-pitched placement thocks, pentatonic clear chimes, Fever fanfares, booster SFX, and mute toggle (zero external audio downloads).
- **Retention & Customization**
  - **7-Day Daily Streak** rewards (coins, gems, and boosters; **2× coins** for PRO owners).
  - **4 Board Themes**: Midnight Sapphire (free), Slate & Ivory, Jade Courtyard, and Royal Obsidian (PRO).
  - **Personal Records**: Best score, Adventure level, highest combo, total lines cleared, games played, and clipboard share button.
- **Monetization & Ad-Free PRO**
  - Banner, interstitial, and rewarded video ad slots (simulated preview slots ready for AdMob / web ad SDKs).
  - **Prism Drop PRO (`$4.99` one-time)** permanently disables all banner, interstitial, and forced video ads, grants +500 Gems, +500 Coins, the Royal Obsidian theme, 2× daily coins, and 1 free instant Revive per run.
  - Real **Google Play Billing** integration (Digital Goods API + Payment Request API for Play Store TWA, plus native `window.AndroidBilling` bridge) with fail-closed server-side receipt verification in `server.ts`. Standard web browsers never auto-confirm unpaid real-money purchases.

---

## Controls

| Action | Mobile / Touch | Desktop / Mouse | Keyboard |
| --- | --- | --- | --- |
| Pick piece | Touch & drag from tray | Drag or click piece | `1`, `2`, `3` |
| Move piece | Drag (auto vertical offset) | Move pointer | `Arrow Keys` or `WASD` |
| Place piece | Release on board | Release or click board | `Enter` or `Space` |
| Pause / Cancel booster | Pause button | Pause button | `Esc` |
| Mute / Unmute | Sound button | Sound button | `M` |

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React
- **Game Engine:** Custom Canvas 2D simulation + Web Audio API synthesizer
- **Backend:** Express 4 (`server.ts`) for Google Play Developer API receipt verification and Vite dev middleware
- **Persistence:** `localStorage` (`src/game/storage.ts`) for single-player scores, settings, progress, economy, and verified purchases

---

## Project Structure

```text
.
├── index.html                  # HTML entry, mobile viewport & Google Fonts
├── metadata.json               # App name & metadata
├── package.json                # Scripts & dependencies
├── server.ts                   # Express server + Google Play receipt verification API
├── vite.config.ts              # Vite build config + asset copy plugin
├── .env.example                # Environment variable placeholders
├── public/                     # Static public assets (favicon)
└── src/
    ├── main.tsx                # React mount entry
    ├── index.css               # Tailwind CSS v4 & compositor-only animations
    ├── App.tsx                 # Game shell, HUD, modals & billing orchestration
    ├── assets/images/          # Generated key art, backdrop & PRO crown assets
    ├── game/
    │   ├── types.ts            # TypeScript interfaces & enums
    │   ├── constants.ts        # Gem palettes, themes, 29 shapes, store & rewards
    │   ├── engine.ts           # Isolated 60fps Canvas 2D engine & FX system
    │   ├── audio.ts            # Procedural Web Audio synthesizer
    │   ├── storage.ts          # localStorage save/load manager
    │   ├── billingCatalog.ts   # Shared Google Play SKU catalog & URL validator
    │   └── billing.ts          # Digital Goods API & Android billing bridge
    └── components/
        ├── BoardCanvas.tsx     # Isolated Canvas wrapper with ResizeObserver
        ├── TitleScreen.tsx     # Title screen with SVG lockup & mode selector
        ├── StoreModal.tsx      # IAP store (PRO, Gems, Boosters, Themes)
        ├── AdModals.tsx        # Banner ad bar & rewarded/interstitial player
        ├── DailyModal.tsx      # 7-day login reward modal
        └── StatsModal.tsx      # Personal records & ad-free status modal
```

---

## Local Development

### Prerequisites
- Node.js 20+ (or Bun)
- npm

### Install & Run

```bash
npm install
npm run dev
```

The Express server with Vite middleware runs at `http://localhost:3000`.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start dev server (`tsx server.ts`) with `/api/*` routes |
| `npm run build` | Build frontend into `dist/` and bundle `server.ts` into `server.js` |
| `npm run start` | Run the production server (`node server.js`) |
| `npm run lint` | Run TypeScript type check (`tsc --noEmit`) |
| `npm run clean` | Remove `dist/` and `server.js` |

---

## Environment Variables

Copy `.env.example` to `.env` and fill in values as needed (never commit `.env` or secret keys):

| Variable | Scope | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Server | Optional platform runtime key |
| `APP_URL` | Server | Deployed app URL |
| `GOOGLE_PLAY_PACKAGE_NAME` | Server | Android package ID (e.g. `com.yourstudio.prismdrop`) for receipt verification |
| `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` | Server | Full JSON contents of your Google Cloud service account key with Play Developer API access |
| `VITE_PLAY_STORE_PACKAGE_NAME` | Client | Public Android package ID used to generate the Play Store link on web browsers |

### Google Play In-App Product SKUs

Defined in `src/game/billingCatalog.ts`:

| Product ID | Play Console SKU | Type | Default Price |
| --- | --- | --- | --- |
| `pro_pass` | `prismdrop_pro_pass` | Non-consumable | `$4.99` |
| `starter_bundle` | `prismdrop_starter_bundle` | Non-consumable | `$1.99` |
| `gems_pouch` | `prismdrop_gems_pouch_120` | Consumable | `$0.99` |
| `gems_chest` | `prismdrop_gems_chest_700` | Consumable | `$4.99` |
| `gems_vault` | `prismdrop_gems_vault_1600` | Consumable | `$9.99` |
| `gems_crown` | `prismdrop_gems_crown_3600` | Consumable | `$19.99` |

### Server API Endpoints

- `GET /api/billing/status` — Returns whether server-side Google Play verification is configured, the Play Store URL, and the public SKU catalog.
- `POST /api/billing/verify` — Validates `{ sku, purchaseToken }` against the Google Play Android Publisher API, checks `purchaseState === 0`, acknowledges/consumes the purchase, and blocks replay of redeemed consumable tokens.
- `POST /api/billing/restore` — Re-verifies non-consumable purchase tokens (up to 20 per request).

---

## Package as an Android `.apk` & Publish on GitHub Releases (Free)

You can turn this project into a native installable Android `.apk` completely free using **Capacitor** and share it directly from your GitHub **Releases** page.

### 1. Prerequisites
- **Node.js 20+**
- **Android Studio** (free — includes the Android SDK & Java JDK)

### 2. Build the Web Assets

```bash
npm install
npm run build
```

Verify that `dist/index.html` exists after building.

### 3. Add Capacitor & Android Project

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Prism Drop" "com.yourstudio.prismdrop" --web-dir dist
npx cap add android
npx cap sync android
```

### 4. Generate the `.apk` File

**Option A — Quick Debug APK (Fastest for testing & personal sharing):**

```bash
cd android
./gradlew assembleDebug
```

On Windows PowerShell/CMD, run `gradlew.bat assembleDebug`.  
Your APK is generated at:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

**Option B — Signed Release APK (Recommended for public GitHub Releases):**

1. Open the `android` folder in **Android Studio** (`npx cap open android`).
2. Go to **Build → Generate Signed App Bundle / APK**.
3. Choose **APK** → **Next**.
4. Click **Create new...** to create a keystore file (keep the `.jks` file and password safe and **never commit it to GitHub**).
5. Select the `release` build variant and click **Create**.
6. Your signed APK is generated at:

```text
android/app/build/outputs/apk/release/app-release.apk
```

*(Optionally rename it to `prism-drop-v1.0.0.apk` before uploading.)*

### 5. Upload the `.apk` to GitHub Releases

1. Push your code to your GitHub repository (make sure `.env` and any `.jks` keystore files are in `.gitignore`).
2. On GitHub, open your repository → click **Releases** (right sidebar) → **Draft a new release**.
3. Create a tag (e.g. `v1.0.0`) and title (e.g. `Prism Drop v1.0.0`).
4. In the release description, explain how players install the APK:
   - Download `prism-drop-v1.0.0.apk` on an Android phone.
   - Tap the downloaded file and allow **Install unknown apps** if prompted by Android.
5. Drag and drop your `.apk` file into the **Attach binaries** box.
6. Click **Publish release**.

Players can now download the latest APK directly from:

```text
https://github.com/<your-username>/<your-repo>/releases/latest
```

### Notes for Sideloaded APKs
- **Core gameplay, audio, themes, daily rewards, and `localStorage` saves** all work 100% offline inside the APK.
- **Google Play Billing** only works for apps installed from the Google Play Store. For direct GitHub APK / web builds, connect a free-setup web payment gateway (such as Razorpay, Stripe, or Lemon Squeezy) or publish the APK free on Samsung Galaxy Store, Amazon Appstore, Huawei AppGallery, or itch.io.

---

## Updating Your APK for Future Versions

Whenever you edit the game:

```bash
npm run build
npx cap sync android
```

Then increment `versionCode` and `versionName` inside `android/app/build.gradle`, rebuild the signed APK, and publish a new GitHub Release tag (e.g. `v1.0.1`).

---

## License

This project uses `SPDX-License-Identifier: Apache-2.0`. Add your preferred repository `LICENSE` file if distributing publicly.
