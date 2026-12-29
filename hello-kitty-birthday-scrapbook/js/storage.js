/* ==========================================================================
   IndexedDB Storage, Blob URL Cache & JSON Backup Manager
   ========================================================================== */
(function (root) {
  "use strict";

  const HK = (root.HKScrapbook = root.HKScrapbook || {});

  const DB_NAME = "HKScrapbookDB";
  const DB_VERSION = 1;
  const STATE_STORE = "state";
  const MEDIA_STORE = "media";
  const FALLBACK_PREFIX = "hk_scrapbook_";

  let dbInstance = null;
  let memoryMedia = new Map();
  let urlCache = new Map();
  let remoteData = { state: {}, mediaMap: {} };
  let serverAvailable = false;
  let bootstrapPromise = null;

  function ensureBootstrap() {
    if (bootstrapPromise) return bootstrapPromise;
    bootstrapPromise = (async () => {
      if (root.location && root.location.protocol === "file:") {
        return;
      }
      // 1. Load static scrapbook data (works both locally and when deployed!)
      try {
        const res = await fetch("./data/scrapbook.json", { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          if (json && typeof json === "object") {
            remoteData = {
              state: json.state && typeof json.state === "object" ? json.state : {},
              mediaMap: json.mediaMap && typeof json.mediaMap === "object" ? json.mediaMap : {},
            };
          }
        }
      } catch (_err) {
        // Ignore if missing or offline
      }

      // 2. Check if the local save server (server.py) is running
      try {
        const ping = await fetch("./api/ping", { cache: "no-store" });
        if (ping.ok) {
          const info = await ping.json();
          serverAvailable = Boolean(info && info.ok);
        }
      } catch (_err) {
        serverAvailable = false;
      }
    })();
    return bootstrapPromise;
  }

  async function saveState(key, value) {
    await ensureBootstrap();
    remoteData.state[key] = value;

    if (serverAvailable) {
      try {
        await fetch("./api/state", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key, value }),
        });
      } catch (_err) {
        // Fall through to IndexedDB backup
      }
    }

    try {
      const db = await openDb();
      if (db) {
        await idbRequest(STATE_STORE, "readwrite", (s) => s.put(value, key));
        return;
      }
    } catch (_err) {
      // Fall through to localStorage
    }
    try {
      root.localStorage.setItem(FALLBACK_PREFIX + key, JSON.stringify(value));
    } catch (_err2) {
      // Ignore quota errors on fallback
    }
  }

  async function loadState(key) {
    await ensureBootstrap();
    if (Object.prototype.hasOwnProperty.call(remoteData.state, key)) {
      return remoteData.state[key];
    }
    try {
      const db = await openDb();
      if (db) {
        const val = await idbRequest(STATE_STORE, "readonly", (s) => s.get(key));
        if (val !== undefined) return val;
      }
    } catch (_err) {
      // Fall through
    }
    try {
      const raw = root.localStorage.getItem(FALLBACK_PREFIX + key);
      return raw ? JSON.parse(raw) : undefined;
    } catch (_err2) {
      return undefined;
    }
  }

  async function putMedia(blob, customId) {
    await ensureBootstrap();
    const id = customId || generateId("blob");
    memoryMedia.set(id, blob);
    revokeMediaUrl(id);

    if (serverAvailable) {
      try {
        const res = await fetch(`./api/media/${encodeURIComponent(id)}`, {
          method: "PUT",
          headers: { "Content-Type": (blob && blob.type) || "application/octet-stream" },
          body: blob,
        });
        if (res.ok) {
          const info = await res.json();
          if (info && info.path) {
            remoteData.mediaMap[id] = info.path;
          }
        }
      } catch (_err) {
        // Fall through to IndexedDB
      }
    }

    try {
      const db = await openDb();
      if (db) {
        await idbRequest(MEDIA_STORE, "readwrite", (s) => s.put(blob, id));
      }
    } catch (_err) {
      // Kept in memoryMedia for session fallback
    }
    return id;
  }

  async function getMediaBlob(id) {
    if (!id) return null;
    await ensureBootstrap();
    if (memoryMedia.has(id)) return memoryMedia.get(id);
    if (remoteData.mediaMap[id]) {
      try {
        const res = await fetch(`./${remoteData.mediaMap[id]}`);
        if (res.ok) {
          const blob = await res.blob();
          memoryMedia.set(id, blob);
          return blob;
        }
      } catch (_err) {
        // Fall through to IndexedDB
      }
    }
    try {
      const db = await openDb();
      if (db) {
        const blob = await idbRequest(MEDIA_STORE, "readonly", (s) => s.get(id));
        if (blob) {
          memoryMedia.set(id, blob);
          return blob;
        }
      }
    } catch (_err) {
      return null;
    }
    return null;
  }

  async function getMediaUrl(id) {
    if (!id) return "";
    await ensureBootstrap();
    if (remoteData.mediaMap[id]) {
      return `./${remoteData.mediaMap[id]}`;
    }
    if (urlCache.has(id)) return urlCache.get(id);
    const blob = await getMediaBlob(id);
    if (!blob) return "";
    const objectUrl = URL.createObjectURL(blob);
    urlCache.set(id, objectUrl);
    return objectUrl;
  }

  function revokeMediaUrl(id) {
    if (urlCache.has(id)) {
      URL.revokeObjectURL(urlCache.get(id));
      urlCache.delete(id);
    }
  }

  async function deleteMedia(id) {
    if (!id) return;
    await ensureBootstrap();
    revokeMediaUrl(id);
    memoryMedia.delete(id);
    delete remoteData.mediaMap[id];

    if (serverAvailable) {
      try {
        await fetch(`./api/media/${encodeURIComponent(id)}`, { method: "DELETE" });
      } catch (_err) {
        // Ignore
      }
    }

    try {
      const db = await openDb();
      if (db) {
        await idbRequest(MEDIA_STORE, "readwrite", (s) => s.delete(id));
      }
    } catch (_err) {
      // Ignore
    }
  }

  async function clearAllData() {
    await ensureBootstrap();
    urlCache.forEach((url) => URL.revokeObjectURL(url));
    urlCache.clear();
    memoryMedia.clear();
    remoteData = { state: {}, mediaMap: {} };

    if (serverAvailable) {
      try {
        await fetch("./api/clear", { method: "POST" });
      } catch (_err) {
        // Ignore
      }
    }

    try {
      const db = await openDb();
      if (db) {
        await idbRequest(STATE_STORE, "readwrite", (s) => s.clear());
        await idbRequest(MEDIA_STORE, "readwrite", (s) => s.clear());
      }
    } catch (_err) {
      // Ignore
    }
    try {
      Object.keys(root.localStorage).forEach((k) => {
        if (k.startsWith(FALLBACK_PREFIX)) root.localStorage.removeItem(k);
      });
    } catch (_err2) {
      // Ignore
    }
  }

  function generateId(prefix) {
    const rand = Math.random().toString(36).slice(2, 8);
    return `${prefix || "item"}_${Date.now()}_${rand}`;
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  function openDb() {
    if (dbInstance) return Promise.resolve(dbInstance);
    if (!root.indexedDB) {
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      try {
        const req = root.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (event) => {
          const db = event.target.result;
          if (!db.objectStoreNames.contains(STATE_STORE)) {
            db.createObjectStore(STATE_STORE);
          }
          if (!db.objectStoreNames.contains(MEDIA_STORE)) {
            db.createObjectStore(MEDIA_STORE);
          }
        };
        req.onsuccess = () => {
          dbInstance = req.result;
          resolve(dbInstance);
        };
        req.onerror = () => resolve(null);
      } catch (_err) {
        resolve(null);
      }
    });
  }

  function idbRequest(storeName, mode, action) {
    return openDb().then((db) => {
      if (!db) return null;
      return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = action(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    });
  }
  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  async function dataUrlToBlob(dataUrl) {
    const res = await fetch(dataUrl);
    return res.blob();
  }

  async function exportBundle(stateMap, options) {
    const includeVideos = Boolean(options && options.includeVideos);
    const neededBlobIds = new Set();

    (stateMap.photos || []).forEach((p) => {
      if (p.blobId) neededBlobIds.add(p.blobId);
    });
    (stateMap.videos || []).forEach((v) => {
      if (v.thumbBlobId) neededBlobIds.add(v.thumbBlobId);
      if (includeVideos && v.videoBlobId) neededBlobIds.add(v.videoBlobId);
    });
    (stateMap.tracks || []).forEach((t) => {
      if (t.audioBlobId) neededBlobIds.add(t.audioBlobId);
    });

    const media = {};
    for (const blobId of neededBlobIds) {
      const blob = await getMediaBlob(blobId);
      if (blob) {
        media[blobId] = await blobToDataUrl(blob);
      }
    }

    return {
      schema: "hk-birthday-scrapbook-v1",
      exportedAt: new Date().toISOString(),
      state: stateMap,
      media,
    };
  }

  async function importBundle(bundle) {
    if (!bundle || bundle.schema !== "hk-birthday-scrapbook-v1" || !bundle.state) {
      throw new Error("Invalid scrapbook backup file.");
    }
    await clearAllData();

    const entries = Object.entries(bundle.media || {});
    for (const [blobId, dataUrl] of entries) {
      if (typeof dataUrl === "string" && dataUrl.startsWith("data:")) {
        const blob = await dataUrlToBlob(dataUrl);
        await putMedia(blob, blobId);
      }
    }

    const stateEntries = Object.entries(bundle.state);
    for (const [key, val] of stateEntries) {
      await saveState(key, val);
    }
    return bundle.state;
  }

  /**
   * Parses common YouTube URL formats safely and extracts the 11-char ID.
   */
  function parseYouTubeId(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return null;
    try {
      const url = new URL(rawUrl.trim());
      const host = url.hostname.replace(/^www\./, "").toLowerCase();
      if (host === "youtu.be") {
        const id = url.pathname.slice(1).split("/")[0];
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
      if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
        const vParam = url.searchParams.get("v");
        if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
        const parts = url.pathname.split("/").filter(Boolean);
        if (parts.length >= 2 && ["embed", "shorts", "live", "v"].includes(parts[0])) {
          return /^[a-zA-Z0-9_-]{11}$/.test(parts[1]) ? parts[1] : null;
        }
      }
    } catch (_err) {
      return null;
    }
    return null;
  }

  function isSafeHttpUrl(rawUrl) {
    try {
      const parsed = new URL(rawUrl.trim());
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch (_err) {
      return false;
    }
  }

  HK.Storage = {
    generateId,
    formatTime,
    saveState,
    loadState,
    putMedia,
    getMediaBlob,
    getMediaUrl,
    revokeMediaUrl,
    deleteMedia,
    clearAllData,
    exportBundle,
    importBundle,
    parseYouTubeId,
    isSafeHttpUrl,
  };
})(window);
