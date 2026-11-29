# tresbros.com

Static website for **Tres Hermanos de Kauai** (`tresbros.com`), featuring Eduardo Valenciana's Kauai artwork, personal tours contact info, the Western Airlines Flight 2605 memorial page (`/wal2605.html`), and a link to his book *Jumpseat: A Tale of Twisted Fate*.

## Hosting & Domains

- **Live domain:** `https://tresbros.com` (`www.tresbros.com` redirects to `tresbros.com`)
- **Hosting:** Firebase Hosting — project `tresbros-65965` (configured in `.firebaserc` and `firebase.json`)
- **Domain registrar:** Squarespace Domains
- **DNS:** Google Cloud DNS
- **Repository:** `Kiricon/tresbros.com` (public)

## Requirements

- **Node.js** `>= 20.13.0` (tested on Node 26; see `.nvmrc`)

## Local Development

```bash
npm install
npm run dev
```

This builds the site into `dist/`, serves it at **http://localhost:3000** (set `PORT=...` to override), and automatically rebuilds and reloads your browser whenever you edit any `.html`, `.scss`, or image file.

## Project Structure & How to Edit

This site uses plain HTML + Dart Sass (`sass`) with no JS bundler. Every root `.html` file keeps its exact URL path (for example, `wal2605.html` is served at `/wal2605.html`).

- **Pages (`*.html` at the repo root):**
  - `index.html` — home page
  - `wal2605.html` — Flight 2605 page
  - `kauaiart.html`, `blackart1.html`–`blackart6.html`, `marine01.html`–`marine06.html`, `newart.html`, `newart01.html`, `newart02.html`, `artcat.html`, `blessing.html`, `interest.html`, `journey01.html`, `kalapaki.html`, `letter.html`, `letter02.html`, `map.html` — legacy static HTML pages
  - Edit any `.html` file directly. To add a new page, drop a new `pagename.html` file in the repo root and link to `/pagename.html`.
- **Styles (`scss/`):**
  - `scss/index.scss` compiles to `dist/css/index.css` (used by `index.html`)
  - `scss/wal2605.scss` compiles to `dist/css/wal2605.css` (used by `wal2605.html`)
  - Edit the `.scss` files in `scss/` — never edit `dist/css/` directly (it is regenerated on build and gitignored).
- **Images (`imgs/`):**
  - Drop images into `imgs/` (or `imgs/crew/`) and reference them as `/imgs/your-image.jpg` (or `imgs/your-image.jpg`).
- **Build scripts (`scripts/`):**
  - `scripts/build.mjs` — compiles `scss/*.scss` into `dist/css/*.css` and copies `*.html` and `imgs/` into `dist/`.
  - `scripts/dev.mjs` — dev server with file watching and live browser reload.
  - `scripts/preview.mjs` — builds and serves `dist/` without live-reload injection.
  - `scripts/check.mjs` — builds and crawls `dist/` for broken links/assets and accidental source leaks.

## Build, Preview & Check

```bash
npm run build     # Clean-build static output into dist/
npm run preview   # Build and preview dist/ at http://localhost:4173
npm run check     # Build and crawl dist/ for broken local links/assets
```

`npm run check` verifies that every HTML page and local link/image/stylesheet resolves with HTTP 200 and that no source/config files (`package.json`, `scss/`, `firebase.json`, etc.) leak into `dist/`. It reports pre-existing legacy Yahoo/Geocities 404s as warnings and fails on any new broken link or asset.

## Deploying to Firebase Hosting

Firebase Hosting serves the `dist/` directory (`firebase.json` → `"public": "dist"`), so always run `npm run check` (which runs `npm run build`) before deploying.

1. Log in to Firebase once (if not already authenticated):
   ```bash
   npx firebase-tools login
   ```
2. Build and verify the site:
   ```bash
   npm run check
   ```
3. Deploy hosting:
   ```bash
   npx firebase-tools deploy --only hosting --project tresbros-65965
   ```
   (If the `firebase` CLI is installed globally, you can run `firebase deploy --only hosting --project tresbros-65965` directly.)
