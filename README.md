# 🎀 Dreamy Hello Kitty-Inspired Birthday Scrapbook

A magical, interactive, and **fully customizable** pink birthday surprise scrapbook website filled with memories, unlimited device photo uploads, special videos, music, and personal love notes.

## ✨ Features

- **Welcome & Interactive Birthday Cake**: Customizable recipient name, heading (`HAPPY BIRTHDAY, MY FAVORITE PERSON! 🎀`), birthday message, live countdown / celebration mode, clickable candles to blow out & make a wish, floating hearts & sparkle cursor trail, and `"OPEN YOUR SURPRISE 💗"` action.
- **Opening Birthday Envelope & Personal Letter**: Animated pink bow-sealed envelope that unfolds to reveal your customizable multi-paragraph love letter.
- **📸 Our Memories – Photo Gallery**:
  - Upload unlimited real photos from your device (multiple at once or drag-and-drop) stored in browser IndexedDB.
  - Create, rename, and organize photos into albums.
  - Edit captions, dates, descriptions, cute sticker charms (`🎀`, `💗`, `🍒`, `🐱`, `✨`, `🌸`, `🍓`, `👑`), decorative frame styles, replace images, rearrange order (`←` / `→` or drag-and-drop), and delete.
  - Switch between **Polaroid**, **Aesthetic Grid**, **Pinterest Masonry**, and **Scrapbook Collage** layouts.
  - Full-screen slideshow lightbox with keyboard navigation and Auto-Slideshow.
- **🎬 Our Videos – Special Video Gallery**:
  - Upload multiple videos directly from your device (auto-captures a thumbnail frame!) or add YouTube / external video links.
  - Upload custom thumbnails, edit titles/captions/descriptions/pink frame styles, organize by category, replace videos, reorder, and delete.
  - Watch inside the **Full-Screen Pink Theater Player** with native fullscreen support.
- **🎵 Cute Pink Music Box & Floating Mini-Player**:
  - Built-in dreamy music box chimes plus real uploaded audio tracks / voice notes saved in IndexedDB.
- **✨ Love Notes Wall & Backup**:
  - Pin, edit, and style pastel sticky notes, and export/import your entire customized scrapbook as a `.json` backup from **⚙️ Setup**.

## 🚀 How to Run

1. **Recommended (for persistent IndexedDB storage across browser sessions):**
   ```bash
   cd /Users/yugsharma/.gemini/antigravity/scratch/hello-kitty-birthday-scrapbook
   python3 -m http.server 8000
   ```
   Then open `http://localhost:8000` in Safari or Chrome.
2. **Direct open:** You can also double-click `index.html` directly in Finder.
