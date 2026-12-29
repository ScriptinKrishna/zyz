/* ==========================================================================
   Dreamy Pink Music Box (Built-in Melodies + Uploaded Songs / Voice Notes)
   ========================================================================== */
(function (root) {
  "use strict";

  const HK = (root.HKScrapbook = root.HKScrapbook || {});

  const MELODIES = {
    "builtin-hbd": [
      // Happy Birthday in C major music-box notes [freq, beats]
      [261.63, 0.75], [261.63, 0.25], [293.66, 1], [261.63, 1], [349.23, 1], [329.63, 2],
      [261.63, 0.75], [261.63, 0.25], [293.66, 1], [261.63, 1], [392.0, 1], [349.23, 2],
      [261.63, 0.75], [261.63, 0.25], [523.25, 1], [440.0, 1], [349.23, 1], [329.63, 1], [293.66, 1.5],
      [466.16, 0.75], [466.16, 0.25], [440.0, 1], [349.23, 1], [392.0, 1], [349.23, 2.5],
    ],
    "builtin-lullaby": [
      // Soft dreamy pastel waltz loop
      [523.25, 1], [659.25, 1], [783.99, 1], [659.25, 1], [587.33, 1], [659.25, 1],
      [440.0, 1.5], [523.25, 0.5], [659.25, 2], [587.33, 2],
      [349.23, 1], [440.0, 1], [523.25, 1], [587.33, 1], [523.25, 1], [493.88, 1],
      [392.0, 2], [523.25, 2.5],
    ],
  };

  let tracks = [];
  let currentIndex = 0;
  let isPlaying = false;
  let onToast = null;

  let audioEl = null;
  let audioCtx = null;
  let synthTimer = null;
  let synthNoteIndex = 0;
  let synthElapsed = 0;
  let synthDuration = 16;
  let clippingTrackIndex = -1;

  // DOM refs
  let els = {};

  function parseTimeInput(raw) {
    const val = String(raw || "").trim();
    if (!val) return null;
    if (/^\d+(\.\d+)?$/.test(val)) return Math.max(0, Number(val));
    const parts = val.split(":");
    if (parts.length === 2 && /^\d+$/.test(parts[0]) && /^\d+(\.\d+)?$/.test(parts[1])) {
      return Number(parts[0]) * 60 + Number(parts[1]);
    }
    return null;
  }

  function getAudioCtx() {
    if (!audioCtx) {
      const Ctx = root.AudioContext || root.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playBellNote(freq, durationSec, volume) {
    const ctx = getAudioCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const oscOver = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    oscOver.type = "triangle";
    oscOver.frequency.setValueAtTime(freq * 2, now);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume || 0.14, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(0.45, durationSec * 1.15));

    osc.connect(gain);
    oscOver.connect(overGain);
    overGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    oscOver.start(now);
    const stopAt = now + Math.max(0.5, durationSec * 1.25);
    osc.stop(stopAt);
    oscOver.stop(stopAt);
  }

  function playCelebrationChime() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, i) => {
      setTimeout(() => playBellNote(freq, 0.7, 0.11), i * 85);
    });
  }

  function stopSynth() {
    if (synthTimer) {
      clearTimeout(synthTimer);
      synthTimer = null;
    }
  }

  function computeMelodyDuration(notes) {
    return notes.reduce((acc, n) => acc + n[1] * 0.45, 0);
  }

  function runSynthStep() {
    if (!isPlaying) return;
    const track = tracks[currentIndex];
    if (!track || !MELODIES[track.sourceType]) return;

    const notes = MELODIES[track.sourceType];
    if (synthNoteIndex >= notes.length) {
      synthNoteIndex = 0;
      synthElapsed = 0;
    }

    const [freq, beats] = notes[synthNoteIndex];
    const stepSec = beats * 0.45;
    playBellNote(freq, stepSec, 0.13);

    synthNoteIndex += 1;
    synthElapsed += stepSec;
    updateProgressUi(Math.min(synthElapsed, synthDuration), synthDuration);

    synthTimer = setTimeout(runSynthStep, stepSec * 1000);
  }

  function updateProgressUi(current, duration) {
    if (els.currentTime) els.currentTime.textContent = HK.Storage.formatTime(current);
    if (els.duration) els.duration.textContent = HK.Storage.formatTime(duration);
    if (els.seekBar && duration > 0) {
      els.seekBar.value = String(Math.round((current / duration) * 100));
    }
  }

  function parseStreamingMusicUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return null;
    try {
      const url = new URL(rawUrl.trim());
      const host = url.hostname.replace(/^www\./, "").toLowerCase();

      if (host === "open.spotify.com") {
        // e.g. /track/ID, /album/ID, /playlist/ID, /intl-xx/track/ID
        const match = url.pathname.match(/\/(track|album|playlist|artist|episode)\/([a-zA-Z0-9]+)/);
        if (match) {
          return {
            provider: "spotify",
            embedUrl: `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator`,
            height: match[1] === "track" || match[1] === "episode" ? 152 : 352,
            label: "Spotify",
          };
        }
      }

      if (host === "music.apple.com") {
        // e.g. https://music.apple.com/us/album/... -> https://embed.music.apple.com/us/album/...
        if (url.pathname.length > 1) {
          const isSingle = url.searchParams.has("i") || url.pathname.includes("/song/");
          return {
            provider: "apple",
            embedUrl: `https://embed.music.apple.com${url.pathname}${url.search}`,
            height: isSingle ? 175 : 350,
            label: "Apple Music",
          };
        }
      }
    } catch (_err) {
      return null;
    }
    return null;
  }

  const SONG_THEMES = ["default", "romantic", "dreamy", "party", "cozy"];

  function inferTrackTheme(track) {
    if (!track) return "default";
    if (track.themeMood && SONG_THEMES.includes(track.themeMood)) {
      return track.themeMood;
    }
    const text = `${track.title || ""} ${track.subtitle || ""}`.toLowerCase();
    if (/love|ily|heart|romance|romantic|kiss|forever|slow|darling|baby/.test(text)) return "romantic";
    if (/dream|night|moon|star|cloud|sky|lullaby|sleep|soft/.test(text)) return "dreamy";
    if (/party|birthday|dance|happy|fun|pop|celebrat|upbeat/.test(text)) return "party";
    if (/warm|coffee|sun|morning|acoustic|cozy|peach|chill/.test(text)) return "cozy";
    return "default";
  }

  function applyTrackTheme(track) {
    const body = document.body;
    if (!body) return;
    SONG_THEMES.forEach((t) => {
      if (t !== "default") body.classList.remove(`song-theme-${t}`);
    });
    const mood = inferTrackTheme(track);
    if (mood !== "default") {
      body.classList.add(`song-theme-${mood}`);
    }
  }

  function cycleTrackTheme(idx) {
    const track = tracks[idx];
    if (!track) return;
    const current = inferTrackTheme(track);
    const next = SONG_THEMES[(SONG_THEMES.indexOf(current) + 1) % SONG_THEMES.length];
    track.themeMood = next;
    saveTracks();
    if (idx === currentIndex) applyTrackTheme(track);
    renderPlaylist();
  }

  function updateStreamingEmbed(track) {
    if (!els.embedContainer) return;
    if (!track || (track.sourceType !== "spotify" && track.sourceType !== "apple")) {
      els.embedContainer.innerHTML = "";
      els.embedContainer.classList.add("hidden");
      return;
    }
    els.embedContainer.innerHTML = "";
    const iframe = document.createElement("iframe");
    iframe.src = track.embedUrl;
    iframe.height = String(track.embedHeight || 175);
    iframe.allow = "autoplay *; encrypted-media *; fullscreen *; clipboard-write";
    iframe.loading = "lazy";
    if (track.sourceType === "apple") {
      iframe.sandbox = "allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation";
    }
    els.embedContainer.appendChild(iframe);
    els.embedContainer.classList.remove("hidden");
  }

  function syncPlayStateUi() {
    const track = tracks[currentIndex] || {
      title: "No tracks yet",
      subtitle: "Upload audio or add Spotify / Apple Music",
    };
    if (els.trackTitle) els.trackTitle.textContent = track.title;
    if (els.trackSubtitle) els.trackSubtitle.textContent = track.subtitle || "Custom Audio";
    if (els.floatingTitle) els.floatingTitle.textContent = track.title;
    if (els.floatingState) {
      els.floatingState.textContent =
        track.sourceType === "spotify" || track.sourceType === "apple"
          ? "Use player in Music Box"
          : isPlaying
            ? "Playing ♪"
            : "Paused";
    }

    const isStreaming = track.sourceType === "spotify" || track.sourceType === "apple";
    const progressWrap = els.seekBar ? els.seekBar.closest(".music-progress-wrap") : null;
    if (progressWrap) {
      progressWrap.classList.toggle("hidden", isStreaming);
    }

    if (els.playBtn) {
      if (!tracks.length) {
        els.playBtn.textContent = "➕ Add a Song";
      } else if (isStreaming) {
        els.playBtn.textContent = "🎧 Play in Embed →";
      } else {
        els.playBtn.textContent = isPlaying ? "⏸ Pause Music" : "▶ Play Music";
      }
    }
    if (els.floatingPlayBtn) {
      els.floatingPlayBtn.textContent = isPlaying ? "⏸" : "▶";
    }
    if (els.vinylDisc) {
      els.vinylDisc.classList.toggle("spinning", isPlaying);
    }
    if (els.miniVinyl) {
      els.miniVinyl.classList.toggle("spinning", isPlaying);
    }

    updateStreamingEmbed(track);
    applyTrackTheme(tracks[currentIndex] || null);
    renderPlaylist();
  }

  async function startCurrentTrack() {
    if (!tracks.length) {
      if (els.audioInput) els.audioInput.click();
      return;
    }
    const track = tracks[currentIndex];
    if (!track) return;

    stopSynth();
    if (audioEl) {
      audioEl.pause();
    }

    if (track.sourceType === "spotify" || track.sourceType === "apple") {
      isPlaying = false;
      syncPlayStateUi();
      if (els.embedContainer) {
        els.embedContainer.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      return;
    }

    isPlaying = true;
    if (track.sourceType && MELODIES[track.sourceType]) {
      synthDuration = computeMelodyDuration(MELODIES[track.sourceType]);
      synthNoteIndex = 0;
      synthElapsed = 0;
      updateProgressUi(0, synthDuration);
      syncPlayStateUi();
      runSynthStep();
      return;
    }

    if (track.audioBlobId) {
      const url = await HK.Storage.getMediaUrl(track.audioBlobId);
      if (!url) {
        isPlaying = false;
        syncPlayStateUi();
        if (onToast) onToast("Could not load audio file 🌸");
        return;
      }
      if (!audioEl) {
        audioEl = new Audio();
        audioEl.addEventListener("timeupdate", () => {
          const active = tracks[currentIndex];
          updateProgressUi(audioEl.currentTime || 0, audioEl.duration || 0);
          if (active && Number.isFinite(active.clipEnd) && active.clipEnd > (active.clipStart || 0)) {
            if (audioEl.currentTime >= active.clipEnd) {
              nextTrack();
            }
          }
        });
        audioEl.addEventListener("ended", () => {
          nextTrack();
        });
      }
      if (audioEl.src !== url) {
        audioEl.src = url;
      }
      const startAt = Number.isFinite(track.clipStart) ? track.clipStart : 0;
      if (startAt > 0) {
        if (audioEl.readyState >= 1) {
          audioEl.currentTime = startAt;
        } else {
          audioEl.addEventListener(
            "loadedmetadata",
            () => {
              audioEl.currentTime = startAt;
            },
            { once: true }
          );
        }
      }
      syncPlayStateUi();
      audioEl.play().catch(() => {
        isPlaying = false;
        syncPlayStateUi();
        armAutoplayOnFirstGesture();
      });
    }
  }

  let gestureArmed = false;
  function armAutoplayOnFirstGesture() {
    if (gestureArmed) return;
    gestureArmed = true;
    const resume = () => {
      document.removeEventListener("pointerdown", resume);
      document.removeEventListener("keydown", resume);
      gestureArmed = false;
      if (!isPlaying && tracks.length > 0) {
        startCurrentTrack();
      }
    };
    document.addEventListener("pointerdown", resume, { once: true });
    document.addEventListener("keydown", resume, { once: true });
  }

  function pause() {
    isPlaying = false;
    stopSynth();
    if (audioEl) audioEl.pause();
    syncPlayStateUi();

    if (tracks.length > 0 && tracks[0].sourceType === "uploaded") {
      startCurrentTrack();
    }
  }

  function togglePlay() {
    if (isPlaying) {
      pause();
    } else {
      startCurrentTrack();
    }
  }

  function selectTrack(index, autoPlay) {
    if (!tracks.length) return;
    currentIndex = (index + tracks.length) % tracks.length;
    synthNoteIndex = 0;
    synthElapsed = 0;
    if (autoPlay) {
      startCurrentTrack();
    } else {
      pause();
    }
  }

  function nextTrack() {
    if (!tracks.length) return;
    selectTrack(currentIndex + 1, isPlaying);
  }

  function prevTrack() {
    if (!tracks.length) return;
    selectTrack(currentIndex - 1, isPlaying);
  }

  async function saveTracks() {
    await HK.Storage.saveState("tracks", tracks);
  }

  async function handleAudioUpload(files) {
    const fileArr = Array.from(files || []).filter((f) => f.type.startsWith("audio/"));
    if (!fileArr.length) return;

    let firstAddedIdx = tracks.length;
    for (const file of fileArr) {
      const blobId = await HK.Storage.putMedia(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, "");
      tracks.push({
        id: HK.Storage.generateId("track"),
        title: cleanName || "Sweet Song 🎵",
        subtitle: "Uploaded Audio",
        sourceType: "uploaded",
        audioBlobId: blobId,
      });
    }
    await saveTracks();
    selectTrack(firstAddedIdx, true);
    if (onToast) onToast(`Added ${fileArr.length} track(s) to your Music Box! 🎵`);
  }

  async function deleteTrack(index) {
    const track = tracks[index];
    if (!track || (track.sourceType !== "uploaded" && track.sourceType !== "spotify" && track.sourceType !== "apple")) {
      return;
    }
    const wasPlaying = isPlaying && index === currentIndex;
    if (wasPlaying) pause();

    if (track.audioBlobId) {
      await HK.Storage.deleteMedia(track.audioBlobId);
    }
    tracks.splice(index, 1);
    if (currentIndex >= tracks.length) currentIndex = Math.max(0, tracks.length - 1);
    await saveTracks();
    syncPlayStateUi();
    if (onToast) onToast("Track removed from playlist 🎀");
  }

  function renderPlaylist() {
    if (!els.playlist) return;
    els.playlist.innerHTML = "";

    tracks.forEach((track, idx) => {
      const li = document.createElement("li");
      li.className = "playlist-item" + (idx === currentIndex ? " active" : "");

      const info = document.createElement("div");
      info.className = "playlist-item-info";

      const icon = document.createElement("span");
      icon.textContent = idx === currentIndex && isPlaying ? "🎶" : "🎵";

      const title = document.createElement("span");
      title.className = "playlist-item-title";
      title.textContent = track.title;

      info.append(icon, title);
      li.appendChild(info);

      if (track.sourceType === "uploaded" || track.sourceType === "spotify" || track.sourceType === "apple") {
        const actions = document.createElement("div");
        actions.className = "card-action-group";

        const moodBtn = document.createElement("button");
        moodBtn.type = "button";
        moodBtn.className = "tiny-icon-btn";
        moodBtn.textContent = "🎨";
        moodBtn.title = `Theme mood: ${inferTrackTheme(track)} (click to change)`;
        moodBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          cycleTrackTheme(idx);
        });
        actions.appendChild(moodBtn);

        if (track.sourceType === "uploaded") {
          const clipBtn = document.createElement("button");
          clipBtn.type = "button";
          clipBtn.className = "tiny-icon-btn";
          clipBtn.textContent = "✂️";
          clipBtn.title = "Set start/end clip";
          clipBtn.addEventListener("click", (ev) => {
            ev.stopPropagation();
            openClipModal(idx);
          });
          actions.appendChild(clipBtn);
        }

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "tiny-icon-btn danger";
        delBtn.textContent = "🗑️";
        delBtn.title = "Remove track";
        delBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          deleteTrack(idx);
        });
        actions.appendChild(delBtn);
        li.appendChild(actions);
      }

      li.addEventListener("click", () => selectTrack(idx, true));
      els.playlist.appendChild(li);
    });
  }

  function setTracks(nextTracks) {
    pause();
    tracks = Array.isArray(nextTracks) && nextTracks.length ? nextTracks : [];
    currentIndex = 0;
    syncPlayStateUi();

    if (tracks.length > 0 && tracks[0].sourceType === "uploaded") {
      startCurrentTrack();
    }
  }

  function getTracks() {
    return tracks;
  }

  function openClipModal(idx) {
    const track = tracks[idx];
    if (!track || track.sourceType !== "uploaded") return;
    clippingTrackIndex = idx;
    els.inputClipStart.value = Number.isFinite(track.clipStart)
      ? HK.Storage.formatTime(track.clipStart)
      : "0:00";
    els.inputClipEnd.value = Number.isFinite(track.clipEnd)
      ? HK.Storage.formatTime(track.clipEnd)
      : "";
    els.clipModal.classList.remove("hidden");
  }

  function init(initialTracks, toastFn) {
    tracks = Array.isArray(initialTracks) ? initialTracks : [];
    onToast = toastFn;

    els = {
      vinylDisc: document.getElementById("mainVinylDisc"),
      trackTitle: document.getElementById("musicTrackTitle"),
      trackSubtitle: document.getElementById("musicTrackSubtitle"),
      seekBar: document.getElementById("musicSeekBar"),
      currentTime: document.getElementById("musicCurrentTime"),
      duration: document.getElementById("musicDuration"),
      prevBtn: document.getElementById("musicPrevBtn"),
      playBtn: document.getElementById("musicPlayBtn"),
      nextBtn: document.getElementById("musicNextBtn"),
      playlist: document.getElementById("musicPlaylist"),
      audioInput: document.getElementById("audioUploadInput"),
      uploadBtn: document.getElementById("triggerAudioUploadBtn"),
      addStreamingBtn: document.getElementById("addStreamingMusicBtn"),
      embedContainer: document.getElementById("streamingEmbedContainer"),
      linkModal: document.getElementById("musicLinkModal"),
      linkForm: document.getElementById("musicLinkForm"),
      inputStreamingUrl: document.getElementById("inputStreamingUrl"),
      inputStreamingTitle: document.getElementById("inputStreamingTitle"),
      clipModal: document.getElementById("musicClipModal"),
      clipForm: document.getElementById("musicClipForm"),
      inputClipStart: document.getElementById("inputClipStart"),
      inputClipEnd: document.getElementById("inputClipEnd"),
      clearClipBtn: document.getElementById("clearClipBtn"),
      floatingPlayer: document.getElementById("floatingPlayer"),
      floatingToggleBtn: document.getElementById("floatingToggleBtn"),
      floatingCollapseBtn: document.getElementById("floatingCollapseBtn"),
      floatingTitle: document.getElementById("floatingTrackTitle"),
      floatingState: document.getElementById("floatingTrackState"),
      floatingPlayBtn: document.getElementById("floatingPlayBtn"),
      floatingNextBtn: document.getElementById("floatingNextBtn"),
      miniVinyl: document.getElementById("miniVinylIcon"),
    };

    els.playBtn.addEventListener("click", togglePlay);
    els.nextBtn.addEventListener("click", nextTrack);
    els.prevBtn.addEventListener("click", prevTrack);
    els.floatingPlayBtn.addEventListener("click", togglePlay);
    els.floatingNextBtn.addEventListener("click", nextTrack);

    els.floatingToggleBtn.addEventListener("click", () => {
      els.floatingPlayer.classList.toggle("collapsed");
    });
    els.floatingCollapseBtn.addEventListener("click", () => {
      els.floatingPlayer.classList.add("collapsed");
    });

    els.seekBar.addEventListener("input", () => {
      const track = tracks[currentIndex];
      if (!track) return;
      const pct = Number(els.seekBar.value) / 100;
      if (track.sourceType === "uploaded" && audioEl && Number.isFinite(audioEl.duration)) {
        audioEl.currentTime = pct * audioEl.duration;
      } else if (MELODIES[track.sourceType]) {
        const notes = MELODIES[track.sourceType];
        synthNoteIndex = Math.min(notes.length - 1, Math.floor(pct * notes.length));
        synthElapsed = pct * synthDuration;
        updateProgressUi(synthElapsed, synthDuration);
      }
    });

    els.uploadBtn.addEventListener("click", () => els.audioInput.click());
    els.audioInput.addEventListener("change", (ev) => {
      handleAudioUpload(ev.target.files);
      ev.target.value = "";
    });

    els.addStreamingBtn.addEventListener("click", () => {
      els.inputStreamingUrl.value = "";
      els.inputStreamingTitle.value = "";
      els.linkModal.classList.remove("hidden");
    });

    els.linkForm.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const parsed = parseStreamingMusicUrl(els.inputStreamingUrl.value);
      if (!parsed) {
        if (onToast) onToast("Please paste a valid Spotify or Apple Music link 🎧");
        return;
      }
      const customTitle = els.inputStreamingTitle.value.trim();
      tracks.push({
        id: HK.Storage.generateId("stream"),
        title: customTitle || `${parsed.label} Track 🎧`,
        subtitle: parsed.label,
        sourceType: parsed.provider,
        embedUrl: parsed.embedUrl,
        embedHeight: parsed.height,
      });
      await saveTracks();
      els.linkModal.classList.add("hidden");
      selectTrack(tracks.length - 1, true);
      if (onToast) onToast(`Added ${parsed.label} to your playlist! 🎵🎀`);
    });

    els.clipForm.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const track = tracks[clippingTrackIndex];
      if (!track) return;
      const start = parseTimeInput(els.inputClipStart.value);
      const end = parseTimeInput(els.inputClipEnd.value);
      track.clipStart = start !== null ? start : 0;
      track.clipEnd = end !== null && end > track.clipStart ? end : null;
      await saveTracks();
      els.clipModal.classList.add("hidden");
      selectTrack(clippingTrackIndex, true);
      if (onToast) onToast("Saved your favorite song part! ✂️🎵");
    });

    els.clearClipBtn.addEventListener("click", async () => {
      const track = tracks[clippingTrackIndex];
      if (!track) return;
      delete track.clipStart;
      delete track.clipEnd;
      await saveTracks();
      els.clipModal.classList.add("hidden");
      selectTrack(clippingTrackIndex, true);
      if (onToast) onToast("Reset to full song 🎵");
    });

    syncPlayStateUi();

    if (tracks.length > 0 && tracks[0].sourceType === "uploaded") {
      startCurrentTrack();
    }
  }

  HK.Music = {
    init,
    setTracks,
    getTracks,
    pause,
    togglePlay,
    playCelebrationChime,
  };
})(window);
