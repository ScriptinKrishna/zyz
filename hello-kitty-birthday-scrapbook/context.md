# Project Context: Dreamy Hello Kitty-Inspired Birthday Scrapbook

## Overview
A zero-build, static HTML5 / CSS3 / vanilla ES6+ customizable birthday scrapbook website with a pastel pink Hello Kitty-inspired aesthetic. Designed to work both via a local HTTP server and `file://` (uses regular `<script defer>` tags attached to `window.HKScrapbook`, avoiding ES module CORS issues).

- **Project Root:** `/Users/yugsharma/.gemini/antigravity/scratch/hello-kitty-birthday-scrapbook`
- **Local Server:** `ruby -run -e httpd /Users/yugsharma/.gemini/antigravity/scratch/hello-kitty-birthday-scrapbook -p 8090` (`http://localhost:8090`)

---

## File Structure & Responsibilities

- **`index.html`**
  - Semantic layout for all 6 sections (`#welcome`, `#letter`, `#memories`, `#videos`, `#music`, `#notes`), floating mini-player (`#floatingPlayer`), and all modals (`#photoEditModal`, `#photoLightbox`, `#videoModal`, `#videoLightbox`, `#musicLinkModal`, `#musicClipModal`, `#letterEditModal`, `#noteModal`, `#settingsModal`).
  - Contains original inline SVGs (brand bow, kawaii kitty mascot, interactive 5-candle birthday cake, clouds, cherries, star doodles, envelope wax seal).

- **`index.html` & `css/styles.css` (`body.gift-mode`, `?v=3`)**
  - Temporarily removed `class="gift-mode"` from `<body>` and restored `#openSettingsBtn` (`⚙️ Setup`) in `index.html` so the user can export/import their `.json` scrapbook backup.
  - **Import Fix (`app.js?v=4`)**: `applyFullState()` now calls `applyBackgroundPhoto()`, and backup import displays clear `alert()` feedback on success or error (since toast popups are silenced).
  - Uses the 10-shade pink palette (`--hot-fuchsia: #ff0a54`, `--wild-strawberry: #ff477e`, `--bubblegum-pink: #ff5c8a`, `--petal-rouge: #ff7096`, `--bubblegum-tint: #ff85a1`, `--cotton-candy: #ff99ac`, `--cherry-blossom: #fbb1bd`, `--pastel-pink: #f9bec7`, `--cotton-rose: #f7cad0`, `--soft-blush: #fae0e4`, with deep berry ink `#490014` / `#930027`).
  - Clean, simple, non-glittery UI (soft linear gradient background, subtle shadows, minimal halos).
  - Scrapbook textures (dotted canvas, gingham, washi tape, scalloped/lace borders).
  - 4 photo gallery layouts: `.layout-polaroid`, `.layout-grid`, `.layout-masonry`, `.layout-scrapbook`.
  - Pink video cards (`.theme-rose`, `.theme-cinema`, `.theme-strawberry`, `.theme-sparkle`), spinning vinyl disc, sticky notes, modals, lightboxes, and responsive breakpoints.

- **`js/illustrations.js`** (`window.HKScrapbook.Art`)
  - `STICKERS`: emoji charm map (`bow`, `heart`, `cherry`, `kitty`, `sparkle`, `flower`, `strawberry`, `crown`, `none`).
  - `buildArtCardDataUri(variant)` & `buildVideoThumbDataUri(title, subtitle)`: SVG data-URI generators for starter sample cards.
  - `startCanvasBirthdayReel(container, recipientName)`: animated `<canvas>` birthday greeting reel for the built-in sample video card.

- **`js/storage.js`** (`window.HKScrapbook.Storage`)
  - IndexedDB wrapper (`HKScrapbookDB` v1) with `state` store (config, albums, metadata) and `media` store (binary `Blob`s for uploaded photos, videos, custom thumbnails, and audio).
  - Falls back to `localStorage` (`hk_scrapbook_*`) for state if IndexedDB is unavailable.
  - `getMediaUrl(id)` / `deleteMedia(id)` with `ObjectURL` caching & revocation.
  - `exportBundle(stateMap, { includeVideos })` & `importBundle(bundle)` (`schema: "hk-birthday-scrapbook-v1"`).
  - URL helpers: `parseYouTubeId(rawUrl)` and `isSafeHttpUrl(rawUrl)`.

- **`js/defaults.js`** (`window.HKScrapbook.Defaults`)
  - `createDefaults()`: returns initial `config` (with `cursorSparkles: false` and `floatingAmbient: false` for a clean UI), `photoAlbums`, 4 illustrated `photos`, `videoCategories`, 1 `canvas-reel` sample `videos` entry, empty `tracks: []` (built-in sample tracks removed), and 4 `notes`.

- **`js/effects.js`** (`window.HKScrapbook.Effects`)
  - Disabled (no-op `init`, `setOptions`, `burstConfetti`) for a clean, calm, non-glittery UI.

- **`js/app.js`**
  - Bootstraps all modules from IndexedDB/defaults, manages Welcome hero, countdown/celebration mode, interactive cake candles, `"OPEN YOUR SURPRISE 💗"` action, interactive opening envelope & editable letter, custom website background photo (`bgBlobId`, `bgFit`, `bgPosition` with soft pink readability overlay), and safely guards optional settings/customize buttons when removed in Gift Mode.

- **`js/music.js`** (`window.HKScrapbook.Music`)
  - Web Audio API celesta synthesizer (`builtin-hbd`, `builtin-lullaby`).
  - Multi-file audio upload (`<input type="file" accept="audio/*" multiple>`) persisted in IndexedDB.
  - **Song Clipping (`#musicClipModal`)**: `clipStart` & `clipEnd` (in seconds, parsed from `mm:ss` or numeric seconds) for uploaded audio tracks.
  - **Spotify & Apple Music Embeds (`#musicLinkModal`)**: `parseStreamingMusicUrl(rawUrl)` converts `open.spotify.com` and `music.apple.com` links into safe `<iframe>` embeds inside `#streamingEmbedContainer`.
  - **Main Left Player**: Hides the `0:00` seek bar for Spotify/Apple Music tracks (which play inside their own embed on the right), shows `🎧 Play in Embed →`, and includes `ily` in the `romantic` theme mood detection. Added `?v=2` cache-busting on `styles.css` and `music.js`.

- **`js/gallery.js`** (`window.HKScrapbook.Gallery`)
  - Multi-photo upload + drag-and-drop, album CRUD, 4-way layout switcher, card drag-and-drop & `←`/`→` reordering, edit/replace/sticker/frame modal, and full-screen auto-playing slideshow lightbox (`#photoLightbox`).
  - Uses a `renderSeq` token in `renderGalleryGrid()` to prevent async IndexedDB race conditions.

- **`js/videos.js`** (`window.HKScrapbook.Videos`)
  - Multi-video upload + drag-and-drop, automatic `<canvas>` thumbnail frame capture (`captureVideoThumbnail`), custom thumbnail upload, YouTube/external URL modal, category CRUD, reorder/replace/edit/delete, and full-screen Pink Theater player (`#videoLightbox`) with native fullscreen support.
  - Uses a `renderSeq` token in `renderVideoGrid()` to prevent async race conditions.

- **`js/notes.js`** (`window.HKScrapbook.Notes`)
  - Love Notes / Wishes wall (`#notesGrid`): add, edit, reorder, delete, and choose pastel paper & sticker styles.

- **`js/photobooth.js`** (`window.HKScrapbook.PhotoBooth`)
  - Polaroid Photo Booth (`#photobooth`): live webcam selfie (`getUserMedia`) or photo upload, 4 Polaroid frame styles + caption, PNG download, and direct save to Our Memories (`HK.Gallery.addPhotoFromBlob`).

- **`js/places.js`** (`window.HKScrapbook.Places`)
  - Places We've Met & Visited (`#placesGrid`): add, edit, delete special places with optional photo upload persisted in IndexedDB.

- **`js/app.js`**
  - Bootstraps all modules from IndexedDB/defaults, manages Welcome hero, countdown/celebration mode, interactive cake candles, `"OPEN YOUR SURPRISE 💗"` action, interactive opening envelope & editable letter, Customize Mode (`body.customize-mode`), Settings & Backup modal, and toast notifications.

---

- **`promt.md`**
  - Complete A-to-Z replication prompt describing the entire architecture, palette, features, and modules so any AI agent can rebuild the project from scratch.

## Verification Commands
- **DOM ID & Asset Check (Perl):**
  Checks all `getElementById("...")` calls across `js/*.js` and `data-close-modal` attributes against `index.html`.
- **JS Syntax & Unit Check (JavaScriptCore):**
  `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc` loads all 9 JS modules with a mocked `window`/`document` and verifies defaults, URL parsing, and time formatting.
