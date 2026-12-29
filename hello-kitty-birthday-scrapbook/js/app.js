/* ==========================================================================
   Main Application Controller: Welcome Hero, Cake, Envelope, Letter & Setup
   ========================================================================== */
(function (root) {
  "use strict";

  const HK = (root.HKScrapbook = root.HKScrapbook || {});

  let config = null;
  let countdownInterval = null;
  let envelopeOpen = false;
  let toastTimeout = null;

  function showToast(_message) {
    // Quiet clean UI: no floating toast popups
  }

  async function applyBackgroundPhoto() {
    if (config && config.bgBlobId) {
      const url = await HK.Storage.getMediaUrl(config.bgBlobId);
      if (url) {
        document.body.style.backgroundImage = `linear-gradient(rgba(253, 243, 244, 0.72), rgba(250, 224, 228, 0.72)), url("${url}")`;
        document.body.style.backgroundSize = config.bgFit === "contain" ? "contain" : "cover";
        document.body.style.backgroundPosition = config.bgPosition || "center center";
        document.body.style.backgroundRepeat = "no-repeat";
        return;
      }
    }
    document.body.style.backgroundImage = "";
    document.body.style.backgroundSize = "";
    document.body.style.backgroundPosition = "";
    document.body.style.backgroundRepeat = "";
  }

  async function saveConfig(patch) {
    config = Object.assign({}, config, patch || {});
    await HK.Storage.saveState("config", config);
    renderWelcomeAndLetter();
    applyBackgroundPhoto();
    HK.Effects.setOptions({
      cursorSparkles: config.cursorSparkles !== false,
      floatingAmbient: config.floatingAmbient !== false,
    });
  }

  function renderWelcomeAndLetter() {
    if (!config) return;
    const name = config.recipientName || "Sweetheart";

    document.getElementById("navRecipientName").textContent = name;
    document.getElementById("heroRecipientName").textContent = name;
    document.getElementById("footerRecipientName").textContent = name;
    document.getElementById("heroTitle").textContent =
      config.heroTitle || "HAPPY BIRTHDAY, MY FAVORITE PERSON! 🎀";
    document.getElementById("heroMessage").textContent = config.heroMessage || "";

    document.getElementById("letterGreeting").textContent =
      config.letterGreeting || `My Dearest ${name},`;
    document.getElementById("letterSignature").textContent =
      config.letterSignature || "Forever yours 💕";

    const bodyContainer = document.getElementById("letterBody");
    bodyContainer.innerHTML = "";
    const paragraphs = String(config.letterBody || "").split(/\n\s*\n|\n/);
    paragraphs
      .map((p) => p.trim())
      .filter(Boolean)
      .forEach((text) => {
        const p = document.createElement("p");
        p.textContent = text;
        bodyContainer.appendChild(p);
      });

    updateCountdown();
  }

  function updateCountdown() {
    const grid = document.getElementById("countdownGrid");
    const banner = document.getElementById("celebrationBanner");
    const label = document.getElementById("countdownStatusLabel");
    const toggleBtn = document.getElementById("toggleCelebrationModeBtn");

    const targetMs = config.birthdayDate ? new Date(config.birthdayDate).getTime() : 0;
    const diff = targetMs - Date.now();
    const isCelebrating = Boolean(config.forceCelebration) || !targetMs || diff <= 0;

    grid.classList.toggle("hidden", isCelebrating);
    banner.classList.toggle("hidden", !isCelebrating);

    if (isCelebrating) {
      label.textContent = "🎂✨ Birthday Celebration Mode Active! ✨🎂";
      toggleBtn.textContent = "⏳ Show Countdown";
    } else {
      label.textContent = "✨ Counting Down to Your Special Moment ✨";
      toggleBtn.textContent = "🎉 Celebrate Now!";
      const totalSec = Math.max(0, Math.floor(diff / 1000));
      const days = Math.floor(totalSec / 86400);
      const hours = Math.floor((totalSec % 86400) / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;

      document.getElementById("cdDays").textContent = String(days).padStart(2, "0");
      document.getElementById("cdHours").textContent = String(hours).padStart(2, "0");
      document.getElementById("cdMinutes").textContent = String(mins).padStart(2, "0");
      document.getElementById("cdSeconds").textContent = String(secs).padStart(2, "0");
    }
  }

  function setupCake() {
    const candles = Array.from(document.querySelectorAll(".cake-candle"));
    const blowBtn = document.getElementById("blowCandlesBtn");
    const relightBtn = document.getElementById("relightCandlesBtn");
    const wishBanner = document.getElementById("wishBanner");

    function syncCandleUi() {
      const anyLit = candles.some((c) => c.classList.contains("lit"));
      blowBtn.classList.toggle("hidden", !anyLit);
      relightBtn.classList.toggle("hidden", anyLit);
      wishBanner.classList.toggle("hidden", anyLit);
    }

    function extinguishCandle(candle) {
      if (!candle.classList.contains("lit")) return;
      candle.classList.remove("lit");
      candle.classList.add("blown");
      setTimeout(() => candle.classList.remove("blown"), 950);
    }

    candles.forEach((candle) => {
      const toggle = () => {
        if (candle.classList.contains("lit")) {
          extinguishCandle(candle);
          const remaining = candles.filter((c) => c.classList.contains("lit")).length;
          if (remaining === 0) {
            HK.Music.playCelebrationChime();
            HK.Effects.burstConfetti(root.innerWidth / 2, root.innerHeight / 2, 48);
            showToast("Happy Birthday! Make a wish! 🎂✨");
          }
        } else {
          candle.classList.add("lit");
        }
        syncCandleUi();
      };

      candle.addEventListener("click", toggle);
      candle.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          toggle();
        }
      });
    });

    blowBtn.addEventListener("click", () => {
      candles.forEach((c, idx) => {
        setTimeout(() => {
          extinguishCandle(c);
          if (idx === candles.length - 1) {
            syncCandleUi();
            HK.Music.playCelebrationChime();
            HK.Effects.burstConfetti(root.innerWidth / 2, root.innerHeight / 2, 54);
            showToast("All candles blown out! Your wish is on its way ✨🎀");
          }
        }, idx * 110);
      });
    });

    relightBtn.addEventListener("click", () => {
      candles.forEach((c) => c.classList.add("lit"));
      syncCandleUi();
    });

    syncCandleUi();
  }

  function setEnvelopeOpen(open) {
    envelopeOpen = Boolean(open);
    const wrapper = document.getElementById("envelopeWrapper");
    const hitArea = document.getElementById("envelopeHitArea");
    const toggleBtn = document.getElementById("toggleEnvelopeBtn");

    wrapper.classList.toggle("open", envelopeOpen);
    hitArea.setAttribute("aria-expanded", String(envelopeOpen));
    toggleBtn.textContent = envelopeOpen ? "✉️ Close Envelope" : "💌 Open Envelope";
  }

  function setupEnvelopeAndSurprise() {
    const hitArea = document.getElementById("envelopeHitArea");
    const toggleBtn = document.getElementById("toggleEnvelopeBtn");
    const openSurpriseBtn = document.getElementById("openSurpriseBtn");
    const editLetterBtn = document.getElementById("editLetterBtn");
    const letterModal = document.getElementById("letterEditModal");
    const letterForm = document.getElementById("letterEditForm");

    const toggleEnvelope = () => {
      setEnvelopeOpen(!envelopeOpen);
      if (envelopeOpen) {
        HK.Music.playCelebrationChime();
        HK.Effects.burstConfetti(root.innerWidth / 2, root.innerHeight / 2, 26);
      }
    };

    hitArea.addEventListener("click", toggleEnvelope);
    hitArea.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        toggleEnvelope();
      }
    });
    toggleBtn.addEventListener("click", toggleEnvelope);

    openSurpriseBtn.addEventListener("click", () => {
      HK.Music.playCelebrationChime();
      HK.Effects.burstConfetti(root.innerWidth / 2, root.innerHeight / 3, 60);
      document.getElementById("letter").scrollIntoView({ behavior: "smooth" });
      setTimeout(() => setEnvelopeOpen(true), 420);
      showToast("Surprise opened with endless love! 💗🎀");
    });

    editLetterBtn.addEventListener("click", () => {
      document.getElementById("inputLetterGreeting").value = config.letterGreeting || "";
      document.getElementById("inputLetterBody").value = config.letterBody || "";
      document.getElementById("inputLetterSignature").value = config.letterSignature || "";
      letterModal.classList.remove("hidden");
    });

    letterForm.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      await saveConfig({
        letterGreeting: document.getElementById("inputLetterGreeting").value.trim(),
        letterBody: document.getElementById("inputLetterBody").value.trim(),
        letterSignature: document.getElementById("inputLetterSignature").value.trim(),
      });
      letterModal.classList.add("hidden");
      setEnvelopeOpen(true);
      showToast("Personal birthday letter updated! 💌");
    });
  }

  function setupSettingsAndBackup() {
    const settingsModal = document.getElementById("settingsModal");
    const settingsForm = document.getElementById("settingsForm");
    const openSettingsBtn = document.getElementById("openSettingsBtn");
    const editHeroQuickBtn = document.getElementById("editHeroQuickBtn");
    const editBirthdayDateBtn = document.getElementById("editBirthdayDateBtn");
    const toggleCelebrateBtn = document.getElementById("toggleCelebrationModeBtn");
    const burstConfettiBtn = document.getElementById("burstConfettiBtn");
    const toggleCustomizeBtn = document.getElementById("toggleCustomizeBtn");

    const exportBtn = document.getElementById("exportBackupBtn");
    const importBtn = document.getElementById("importBackupBtn");
    const importInput = document.getElementById("importBackupInput");
    const resetBtn = document.getElementById("resetAllBtn");

    function openSettings() {
      document.getElementById("setRecipientName").value = config.recipientName || "";
      document.getElementById("setBirthdayDate").value = config.birthdayDate || "";
      document.getElementById("setHeroTitle").value = config.heroTitle || "";
      document.getElementById("setHeroMessage").value = config.heroMessage || "";
      document.getElementById("setCursorSparkles").checked = config.cursorSparkles !== false;
      document.getElementById("setFloatingAmbient").checked = config.floatingAmbient !== false;
      document.getElementById("setForceCelebration").checked = Boolean(config.forceCelebration);
      document.getElementById("clearBgPhotoBtn").classList.toggle("hidden", !config.bgBlobId);
      document.getElementById("setBgFit").value = config.bgFit || "cover";
      document.getElementById("setBgPosition").value = config.bgPosition || "center center";
      settingsModal.classList.remove("hidden");
    }

    document.getElementById("setBgFit").addEventListener("change", (ev) => {
      saveConfig({ bgFit: ev.target.value });
    });
    document.getElementById("setBgPosition").addEventListener("change", (ev) => {
      saveConfig({ bgPosition: ev.target.value });
    });

    const bgInput = document.getElementById("setBgPhotoInput");
    document.getElementById("triggerBgPhotoBtn").addEventListener("click", () => bgInput.click());
    bgInput.addEventListener("change", async (ev) => {
      const file = ev.target.files && ev.target.files[0];
      ev.target.value = "";
      if (!file || !file.type.startsWith("image/")) return;
      if (config.bgBlobId) await HK.Storage.deleteMedia(config.bgBlobId);
      const blobId = await HK.Storage.putMedia(file);
      await saveConfig({ bgBlobId: blobId });
      document.getElementById("clearBgPhotoBtn").classList.remove("hidden");
    });

    document.getElementById("clearBgPhotoBtn").addEventListener("click", async () => {
      if (config.bgBlobId) await HK.Storage.deleteMedia(config.bgBlobId);
      await saveConfig({ bgBlobId: "" });
      document.getElementById("clearBgPhotoBtn").classList.add("hidden");
    });

    if (openSettingsBtn) openSettingsBtn.addEventListener("click", openSettings);
    if (editHeroQuickBtn) editHeroQuickBtn.addEventListener("click", openSettings);
    if (editBirthdayDateBtn) editBirthdayDateBtn.addEventListener("click", openSettings);

    if (toggleCelebrateBtn) {
      toggleCelebrateBtn.addEventListener("click", async () => {
        const next = !config.forceCelebration;
        await saveConfig({ forceCelebration: next });
      });
    }

    if (burstConfettiBtn) {
      burstConfettiBtn.addEventListener("click", () => {
        HK.Effects.burstConfetti(root.innerWidth / 2, root.innerHeight / 3, 60);
        HK.Music.playCelebrationChime();
      });
    }

    if (toggleCustomizeBtn) {
      toggleCustomizeBtn.addEventListener("click", () => {
        const active = document.body.classList.toggle("customize-mode");
        toggleCustomizeBtn.setAttribute("aria-pressed", String(active));
      });
    }

    settingsForm.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      await saveConfig({
        recipientName: document.getElementById("setRecipientName").value.trim() || "Sweetheart",
        birthdayDate: document.getElementById("setBirthdayDate").value,
        heroTitle: document.getElementById("setHeroTitle").value.trim(),
        heroMessage: document.getElementById("setHeroMessage").value.trim(),
        cursorSparkles: document.getElementById("setCursorSparkles").checked,
        floatingAmbient: document.getElementById("setFloatingAmbient").checked,
        forceCelebration: document.getElementById("setForceCelebration").checked,
      });
      settingsModal.classList.add("hidden");
      showToast("Theme & birthday details saved! 🎀✨");
    });

    exportBtn.addEventListener("click", async () => {
      try {
        showToast("Preparing scrapbook backup... 🎁");
        const includeVideos = document.getElementById("exportIncludeVideos").checked;
        const galleryState = HK.Gallery.getState();
        const videoState = HK.Videos.getState();
        const snapshot = {
          config,
          photoAlbums: galleryState.photoAlbums,
          photos: galleryState.photos,
          videoCategories: videoState.videoCategories,
          videos: videoState.videos,
          tracks: HK.Music.getTracks(),
          notes: HK.Notes.getState(),
          places: HK.Places ? HK.Places.getState() : [],
        };
        const bundle = await HK.Storage.exportBundle(snapshot, { includeVideos });
        const blob = new Blob([JSON.stringify(bundle)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `hello-kitty-birthday-scrapbook-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast("Scrapbook backup downloaded! 📤🎀");
      } catch (_err) {
        showToast("Could not export scrapbook backup. Try unchecking large videos.");
      }
    });

    importBtn.addEventListener("click", () => importInput.click());
    importInput.addEventListener("change", async (ev) => {
      const file = ev.target.files && ev.target.files[0];
      ev.target.value = "";
      if (!file) return;
      try {
        showToast("Restoring scrapbook... ✨");
        const text = await file.text();
        const parsed = JSON.parse(text);
        const restored = await HK.Storage.importBundle(parsed);
        applyFullState(restored);
        settingsModal.classList.add("hidden");
        root.alert("Scrapbook restored successfully!");
      } catch (err) {
        root.alert("Import failed: " + (err && err.message ? err.message : "Invalid backup file."));
      }
    });

    resetBtn.addEventListener("click", async () => {
      if (!root.confirm("Reset the entire scrapbook back to original Hello Kitty defaults? All uploaded photos, videos, and custom text will be cleared.")) {
        return;
      }
      await HK.Storage.clearAllData();
      const fresh = HK.Defaults.createDefaults();
      await saveFullState(fresh);
      applyFullState(fresh);
      settingsModal.classList.add("hidden");
      showToast("Scrapbook reset to fresh defaults! 🌸");
    });
  }

  function setupGlobalModalsAndNav() {
    // Modal close buttons & backdrop dismissal
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const modal = document.getElementById(btn.dataset.closeModal);
        if (modal) modal.classList.add("hidden");
      });
    });

    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (ev) => {
        if (ev.target === backdrop) backdrop.classList.add("hidden");
      });
    });

    root.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        document.querySelectorAll(".modal-backdrop").forEach((m) => m.classList.add("hidden"));
      }
    });

    // Mobile menu
    const menuBtn = document.getElementById("mobileMenuBtn");
    const navLinks = document.getElementById("navLinks");
    menuBtn.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });

    // Active section scroll spy
    const sections = ["welcome", "letter", "memories", "videos", "music", "notes", "photobooth", "places"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    const linkMap = new Map(
      Array.from(navLinks.querySelectorAll(".nav-link")).map((a) => [
        a.getAttribute("href").replace("#", ""),
        a,
      ])
    );

    if ("IntersectionObserver" in root) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              linkMap.forEach((a) => a.classList.remove("active"));
              const activeLink = linkMap.get(entry.target.id);
              if (activeLink) activeLink.classList.add("active");
            }
          });
        },
        { rootMargin: "-35% 0px -55% 0px" }
      );
      sections.forEach((s) => observer.observe(s));
    }
  }

  async function saveFullState(state) {
    await HK.Storage.saveState("config", state.config);
    await HK.Storage.saveState("photoAlbums", state.photoAlbums);
    await HK.Storage.saveState("photos", state.photos);
    await HK.Storage.saveState("videoCategories", state.videoCategories);
    await HK.Storage.saveState("videos", state.videos);
    await HK.Storage.saveState("tracks", state.tracks);
    await HK.Storage.saveState("notes", state.notes);
    await HK.Storage.saveState("places", state.places || []);
  }

  function applyFullState(state) {
    config = state.config;
    renderWelcomeAndLetter();
    applyBackgroundPhoto();
    HK.Effects.setOptions({
      cursorSparkles: config.cursorSparkles !== false,
      floatingAmbient: config.floatingAmbient !== false,
    });
    HK.Gallery.setState(state.photoAlbums, state.photos, config.photoLayout);
    HK.Videos.setState(state.videoCategories, state.videos);
    HK.Music.setTracks(state.tracks);
    HK.Notes.setState(state.notes);
    if (HK.Places) HK.Places.setState(state.places || []);
  }

  async function loadAllState() {
    const defaults = HK.Defaults.createDefaults();
    const [savedConfig, savedAlbums, savedPhotos, savedVCats, savedVideos, savedTracks, savedNotes, savedPlaces] =
      await Promise.all([
        HK.Storage.loadState("config"),
        HK.Storage.loadState("photoAlbums"),
        HK.Storage.loadState("photos"),
        HK.Storage.loadState("videoCategories"),
        HK.Storage.loadState("videos"),
        HK.Storage.loadState("tracks"),
        HK.Storage.loadState("notes"),
        HK.Storage.loadState("places"),
      ]);

    return {
      config: Object.assign({}, defaults.config, savedConfig || {}),
      photoAlbums: savedAlbums || defaults.photoAlbums,
      photos: savedPhotos || defaults.photos,
      videoCategories: savedVCats || defaults.videoCategories,
      videos: savedVideos || defaults.videos,
      tracks: (savedTracks || defaults.tracks).filter(
        (t) => t.id !== "builtin_hbd" && t.id !== "builtin_lullaby"
      ),
      notes: savedNotes || defaults.notes,
      places: savedPlaces || defaults.places,
    };
  }

  async function bootstrap() {
    const state = await loadAllState();
    config = state.config;

    HK.Effects.init({
      cursorSparkles: config.cursorSparkles !== false,
      floatingAmbient: config.floatingAmbient !== false,
    });

    HK.Music.init(state.tracks, showToast);

    HK.Gallery.init(
      {
        photoAlbums: state.photoAlbums,
        photos: state.photos,
        layout: config.photoLayout || "polaroid",
      },
      showToast,
      (patch) => saveConfig(patch)
    );

    HK.Videos.init(
      {
        videoCategories: state.videoCategories,
        videos: state.videos,
      },
      showToast,
      () => (config && config.recipientName) || "Sweetheart"
    );

    HK.Notes.init(state.notes, showToast);
    if (HK.PhotoBooth) HK.PhotoBooth.init();
    if (HK.Places) HK.Places.init(state.places);

    setupCake();
    setupEnvelopeAndSurprise();
    setupSettingsAndBackup();
    setupGlobalModalsAndNav();
    renderWelcomeAndLetter();
    applyBackgroundPhoto();

    const heartGate = document.getElementById("heartGate");
    const heartGateBtn = document.getElementById("heartGateBtn");
    if (heartGate && heartGateBtn) {
      heartGateBtn.addEventListener("click", () => {
        heartGate.classList.add("opened");
        if (HK.Music && HK.Music.playCelebrationChime) {
          HK.Music.playCelebrationChime();
        }
      });
    }

    countdownInterval = setInterval(updateCountdown, 1000);
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
})(window);
