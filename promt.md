# Prompt: Build a Dreamy Hello Kitty-Inspired Birthday Scrapbook Website

Build a complete, interactive, and customizable **Hello Kitty-inspired Birthday Scrapbook Website** using pure **HTML5, CSS3, and vanilla ES6+ JavaScript** (zero build tools, no npm/Node required, works both via a local HTTP server and `file://` using `<script defer>` tags attached to a `window.HKScrapbook` namespace).

---

## 1. Visual Design & Color Palette
- **Style:** Clean, calm, modern pink scrapbook aesthetic (no heavy glitters, no particle/confetti clutter, no floating toast popups).
- **Typography:** Google Fonts (`Fredoka`, `Quicksand`, `Caveat`, `Pacifico`) with clean rounded/cursive system fallbacks.
- **Exact 10-Shade Pink Color Palette (CSS variables in `:root`):**
  - `hot_fuchsia`: `#ff0a54`
  - `wild_strawberry`: `#ff477e`
  - `bubblegum_pink`: `#ff5c8a`
  - `petal_rouge`: `#ff7096`
  - `bubblegum_tint`: `#ff85a1`
  - `cotton_candy`: `#ff99ac`
  - `cherry_blossom`: `#fbb1bd`
  - `pastel_pink`: `#f9bec7`
  - `cotton_rose`: `#f7cad0`
  - `soft_blush`: `#fae0e4` (plus `#fdf3f4`, `#fef9fa` for backgrounds and `#490014` / `#930027` for readable berry ink)
- **Original Inline SVGs:** Kawaii kitty mascot with pink bow, brand bow icon, cherries, stars, clouds, 2-tier 5-candle birthday cake, and envelope bow wax seal.

---

## 2. Persistence & Backup (`js/storage.js`)
- **IndexedDB (`HKScrapbookDB` v1):**
  - `state` store: `config`, `photoAlbums`, `photos`, `videoCategories`, `videos`, `tracks`, `notes`, `places`.
  - `media` store: binary `Blob`s for uploaded photos, videos, custom video thumbnails, audio files, place photos, and custom website background photo (`bgBlobId`), with `ObjectURL` caching & revocation.
  - Graceful `localStorage` fallback for state if IndexedDB is unavailable.
- **Backup (`exportBundle` / `importBundle`):**
  - Export/import the entire scrapbook as a `.json` file (`hk-birthday-scrapbook-v1`) converting `Blob`s to/from DataURLs, with an option to include/exclude uploaded videos.

---

## 3. All Required Sections & Features

### A. Heart Welcome Gate (`#heartGate`)
- Full-screen intro card shown on load with `"🎀 A Special Surprise"`, `"For My Favorite Person"`, and a large `💗` heart button.
- Clicking the heart button smoothly fades out the gate, reveals the website, and plays a gentle celebration chime.

### B. Welcome / Landing Section (`#welcome`)
- Heading: `"HAPPY BIRTHDAY, MY FAVORITE PERSON! 🎀"`, customizable recipient name & welcome message.
- Live Birthday Countdown (`Days`, `Hours`, `Mins`, `Secs`) with a **Celebrate Now!** toggle.
- Interactive 2-tier Birthday Cake with 5 clickable candles that blow out with smoke puffs and can be relit.
- `"OPEN YOUR SURPRISE 💗"` CTA button that scrolls smoothly to `#letter` and opens the envelope.

### C. Opening Birthday Envelope & Personal Letter (`#letter`)
- Animated pink envelope with a bow wax seal that unfolds to slide out a lined stationery letter with editable greeting, multi-paragraph body, and signature.

### D. 📸 Our Memories – Photo Gallery (`#memories`, `js/gallery.js`)
- Multi-file device image upload + drag-and-drop stored in IndexedDB.
- Create, rename, and delete photo albums.
- Edit modal: caption, date, personal description, album, sticker charm (`🎀`, `💗`, `🍒`, `🐱`, `✨`, `🌸`, `🍓`, `👑`, `none`), decorative frame (`classic`, `gingham`, `lace`, `ribbon`, `dream`), and replace image.
- Drag-and-drop & `←`/`→` reordering, delete, and 4-way layout switcher (**Polaroid**, **Grid**, **Pinterest Masonry**, **Scrapbook Collage**).
- Full-screen slideshow lightbox with keyboard navigation (`ArrowLeft`, `ArrowRight`, `Escape`) and Auto-Slideshow.

### E. 🎬 Our Videos – Special Video Gallery (`#videos`, `js/videos.js`)
- Multi-video device upload + drag-and-drop stored in IndexedDB, with automatic `<canvas>` thumbnail frame capture.
- Add YouTube links (auto-parsed to embed + thumbnail) or direct `.mp4`/`.webm` links.
- Custom thumbnail image upload, title/caption/date/description/pink frame theme editing, category tabs CRUD, reorder, replace, and delete.
- Full-screen Pink Theater Player (`#videoLightbox`) with native fullscreen support and a built-in animated `<canvas>` birthday reel for the sample card.

### F. 🎵 Cute Pink Music Box (`#music`, `js/music.js`)
- Starts with an empty playlist (`tracks: []`).
- **Uploaded Audio:** Multi-file upload (`.mp3`, `.m4a`, `.wav`) stored in IndexedDB, with **Start/End Time Clipping** (`#musicClipModal` supporting `mm:ss` or seconds) and autoplay on enter (with first-gesture fallback if blocked).
- **Spotify & Apple Music:** `#musicLinkModal` parses `open.spotify.com` and `music.apple.com` links into `<iframe>` embeds inside `#streamingEmbedContainer`.
- **Song-Driven Theme Moods:** Automatically shifts `body.song-theme-*` (`default`, `romantic`, `dreamy`, `party`, `cozy`) based on the active song's title/mood, with a `🎨` button per track to cycle moods manually.
- Syncs with a collapsible floating mini-player (`#floatingPlayer`).

### G. ✨ Personal Love Notes Wall (`#notes`, `js/notes.js`)
- Add, edit, reorder, and delete pastel sticky notes with paper styles (`blush`, `cream`, `gingham`, `lavender`, `berry`) and sticker charms.

### H. 📷 Kawaii Polaroid Photo Booth (`#photobooth`, `js/photobooth.js`)
- Live webcam selfie (`getUserMedia`) or image file picker, rendered onto `<canvas>` with 4 Polaroid frame styles and custom caption.
- Download as PNG or save directly into **Our Memories**.

### I. 📍 Places We've Met & Visited (`#places`, `js/places.js`)
- Add, edit, and delete special places with name, date, tag, memory story, and optional uploaded photo.

### J. ⚙️ Setup, Custom Background & Gift Mode (`js/app.js`)
- Setup modal (`#settingsModal`) to edit recipient name, birthday date, welcome text, upload a **Custom Website Background Photo** (`bgBlobId`) with **Image Fit** (`cover` / `contain`) and **Crop Position** (`center`, `top`, `bottom`, `left`, `right`), and export/import/reset backups.
- Support `body.gift-mode` CSS class to hide all upload, edit, delete, and customization controls for final gift viewing.
