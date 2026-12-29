/* ==========================================================================
   Our Videos – Special Video Gallery, Auto-Thumbnails, Links & Pink Theater
   ========================================================================== */
(function (root) {
  "use strict";

  const HK = (root.HKScrapbook = root.HKScrapbook || {});

  let categories = [];
  let videos = [];
  let activeCategoryId = "all";
  let onToast = null;
  let getRecipientName = () => "Sweetheart";

  let modalMode = "add-link"; // 'add-link' | 'edit'
  let editingVideoId = null;
  let pendingThumbBlob = null;
  let pendingVideoBlob = null;

  let theaterList = [];
  let theaterIndex = 0;
  let stopCanvasReel = null;
  let renderSeq = 0;

  let els = {};

  function getFilteredVideos() {
    if (activeCategoryId === "all") return videos;
    return videos.filter((v) => v.categoryId === activeCategoryId);
  }

  async function persistAll() {
    await HK.Storage.saveState("videoCategories", categories);
    await HK.Storage.saveState("videos", videos);
  }

  /**
   * Captures a frame from a local video Blob as a JPEG Blob thumbnail.
   */
  function captureVideoThumbnail(videoFile) {
    return new Promise((resolve) => {
      const tempVideo = document.createElement("video");
      tempVideo.preload = "metadata";
      tempVideo.muted = true;
      tempVideo.playsInline = true;
      const objUrl = URL.createObjectURL(videoFile);

      let settled = false;
      const finish = (blob) => {
        if (settled) return;
        settled = true;
        URL.revokeObjectURL(objUrl);
        resolve(blob);
      };

      const timer = setTimeout(() => finish(null), 4000);

      tempVideo.onloadeddata = () => {
        const seekTo = Math.min(0.8, Math.max(0.1, (tempVideo.duration || 1) * 0.15));
        tempVideo.currentTime = seekTo;
      };

      tempVideo.onseeked = () => {
        try {
          const w = tempVideo.videoWidth || 640;
          const h = tempVideo.videoHeight || 360;
          const canvas = document.createElement("canvas");
          canvas.width = 640;
          canvas.height = Math.max(240, Math.round((640 * h) / w));
          const ctx = canvas.getContext("2d");
          ctx.drawImage(tempVideo, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(
            (blob) => {
              clearTimeout(timer);
              finish(blob);
            },
            "image/jpeg",
            0.84
          );
        } catch (_err) {
          clearTimeout(timer);
          finish(null);
        }
      };

      tempVideo.onerror = () => {
        clearTimeout(timer);
        finish(null);
      };

      tempVideo.src = objUrl;
    });
  }

  async function resolveThumbSrc(video) {
    if (video.thumbBlobId) {
      const url = await HK.Storage.getMediaUrl(video.thumbBlobId);
      if (url) return url;
    }
    if (video.youtubeId) {
      return `https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg`;
    }
    return (
      video.thumbDataUri ||
      HK.Art.buildVideoThumbDataUri(video.title, video.caption || "Cute Pink Video")
    );
  }

  function renderCategoryTabs() {
    if (!els.catTabs) return;
    els.catTabs.innerHTML = "";

    const allTab = document.createElement("button");
    allTab.type = "button";
    allTab.className = "album-tab" + (activeCategoryId === "all" ? " active" : "");
    allTab.textContent = `🎬 All Videos (${videos.length})`;
    allTab.addEventListener("click", () => {
      activeCategoryId = "all";
      render();
    });
    els.catTabs.appendChild(allTab);

    categories.forEach((cat) => {
      const count = videos.filter((v) => v.categoryId === cat.id).length;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "album-tab" + (activeCategoryId === cat.id ? " active" : "");
      btn.textContent = `${cat.name} (${count})`;
      btn.addEventListener("click", () => {
        activeCategoryId = cat.id;
        render();
      });
      els.catTabs.appendChild(btn);
    });

    const isCustom = activeCategoryId !== "all";
    els.renameCatBtn.classList.toggle("hidden", !isCustom);
    els.deleteCatBtn.classList.toggle("hidden", !isCustom || categories.length <= 1);
  }

  function moveVideoOrder(videoId, delta) {
    const filtered = getFilteredVideos();
    const pos = filtered.findIndex((v) => v.id === videoId);
    const target = filtered[pos + delta];
    if (!target) return;

    const idxA = videos.findIndex((v) => v.id === videoId);
    const idxB = videos.findIndex((v) => v.id === target.id);
    if (idxA < 0 || idxB < 0) return;

    const tmp = videos[idxA];
    videos[idxA] = videos[idxB];
    videos[idxB] = tmp;
    persistAll();
    renderVideoGrid();
  }

  async function deleteVideo(videoId) {
    const idx = videos.findIndex((v) => v.id === videoId);
    if (idx < 0) return;
    const [removed] = videos.splice(idx, 1);
    if (removed.videoBlobId) await HK.Storage.deleteMedia(removed.videoBlobId);
    if (removed.thumbBlobId) await HK.Storage.deleteMedia(removed.thumbBlobId);
    await persistAll();
    render();
    if (onToast) onToast("Video removed from gallery 🎬");
  }

  async function renderVideoGrid() {
    if (!els.grid) return;
    const seq = ++renderSeq;
    const list = getFilteredVideos();
    els.countLabel.textContent = `${list.length} ${list.length === 1 ? "video" : "videos"}`;
    els.emptyState.classList.toggle("hidden", list.length > 0);

    const resolvedThumbs = await Promise.all(list.map((video) => resolveThumbSrc(video)));
    if (seq !== renderSeq) return;

    els.grid.innerHTML = "";

    const catMap = new Map(categories.map((c) => [c.id, c.name]));

    for (let i = 0; i < list.length; i++) {
      const video = list[i];
      const card = document.createElement("article");
      card.className = `video-card theme-${video.theme || "rose"}`;

      const bowTag = document.createElement("span");
      bowTag.className = "video-bow-tag";
      bowTag.textContent = `🎀 ${catMap.get(video.categoryId) || "Special Clip"}`;
      card.appendChild(bowTag);

      const thumbBox = document.createElement("div");
      thumbBox.className = "video-thumb-box";

      const img = document.createElement("img");
      img.alt = video.title || "Birthday video thumbnail";
      img.src = resolvedThumbs[i];
      img.onerror = () => {
        img.src = HK.Art.buildVideoThumbDataUri(video.title, "Pink Cinema Clip");
      };

      const overlay = document.createElement("div");
      overlay.className = "video-play-overlay";
      const playIcon = document.createElement("span");
      playIcon.className = "heart-play-btn";
      playIcon.textContent = "▶";
      overlay.appendChild(playIcon);

      const sourcePill = document.createElement("span");
      sourcePill.className = "video-source-pill";
      sourcePill.textContent =
        video.sourceType === "youtube"
          ? "YouTube"
          : video.sourceType === "external"
            ? "Video Link"
            : video.sourceType === "canvas-reel"
              ? "Animated Reel"
              : "Uploaded Video";

      thumbBox.append(img, overlay, sourcePill);
      thumbBox.addEventListener("click", () => openTheater(i));
      card.appendChild(thumbBox);

      const body = document.createElement("div");
      body.className = "video-card-body";

      const titleRow = document.createElement("div");
      titleRow.className = "photo-meta-line";
      const h3 = document.createElement("h3");
      h3.className = "video-title";
      h3.textContent = video.title || "Special Video";
      titleRow.appendChild(h3);

      if (video.date) {
        const dBadge = document.createElement("span");
        dBadge.className = "date-badge";
        dBadge.textContent = video.date;
        titleRow.appendChild(dBadge);
      }
      body.appendChild(titleRow);

      if (video.caption) {
        const cap = document.createElement("p");
        cap.className = "video-caption";
        cap.textContent = video.caption;
        body.appendChild(cap);
      }

      if (video.description) {
        const desc = document.createElement("p");
        desc.className = "video-desc";
        desc.textContent = video.description;
        body.appendChild(desc);
      }

      const actionsBar = document.createElement("div");
      actionsBar.className = "card-actions-bar";

      const moveGroup = document.createElement("div");
      moveGroup.className = "card-action-group";

      const leftBtn = document.createElement("button");
      leftBtn.type = "button";
      leftBtn.className = "tiny-icon-btn";
      leftBtn.textContent = "←";
      leftBtn.disabled = i === 0;
      leftBtn.addEventListener("click", () => moveVideoOrder(video.id, -1));

      const rightBtn = document.createElement("button");
      rightBtn.type = "button";
      rightBtn.className = "tiny-icon-btn";
      rightBtn.textContent = "→";
      rightBtn.disabled = i === list.length - 1;
      rightBtn.addEventListener("click", () => moveVideoOrder(video.id, 1));

      moveGroup.append(leftBtn, rightBtn);

      const editGroup = document.createElement("div");
      editGroup.className = "card-action-group";

      const watchBtn = document.createElement("button");
      watchBtn.type = "button";
      watchBtn.className = "tiny-icon-btn";
      watchBtn.textContent = "▶ Play";
      watchBtn.addEventListener("click", () => openTheater(i));

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "tiny-icon-btn";
      editBtn.textContent = "✏️ Edit";
      editBtn.addEventListener("click", () => openEditModal(video.id));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "tiny-icon-btn danger";
      delBtn.textContent = "🗑️";
      delBtn.addEventListener("click", () => deleteVideo(video.id));

      editGroup.append(watchBtn, editBtn, delBtn);
      actionsBar.append(moveGroup, editGroup);
      body.appendChild(actionsBar);

      card.appendChild(body);
      els.grid.appendChild(card);
    }
  }

  function render() {
    renderCategoryTabs();
    renderVideoGrid();
  }

  async function handleVideoFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith("video/"));
    if (!files.length) {
      if (onToast) onToast("Please choose valid video files (MP4, MOV, WebM) 🎬");
      return;
    }

    const defaultCatId =
      activeCategoryId !== "all" ? activeCategoryId : (categories[0] && categories[0].id) || "vcat_wishes";
    const todayStr = new Date().toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const themes = ["rose", "cinema", "strawberry", "sparkle"];

    if (onToast) onToast("Processing uploaded video(s)... 🎬✨");

    const addedIds = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const videoBlobId = await HK.Storage.putMedia(file);
      const capturedThumb = await captureVideoThumbnail(file);
      const thumbBlobId = capturedThumb ? await HK.Storage.putMedia(capturedThumb) : "";
      const niceTitle = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " ") || "Special Video";

      const item = {
        id: HK.Storage.generateId("video"),
        title: niceTitle,
        caption: "A special video memory 💕",
        description: "",
        categoryId: defaultCatId,
        date: todayStr,
        theme: themes[(videos.length + i) % themes.length],
        sourceType: "upload",
        videoBlobId,
        thumbBlobId,
        thumbDataUri: thumbBlobId
          ? ""
          : HK.Art.buildVideoThumbDataUri(niceTitle, "Uploaded Video 🎀"),
        isSample: false,
      };
      videos.unshift(item);
      addedIds.push(item.id);
    }

    await persistAll();
    render();
    HK.Effects.burstConfetti(root.innerWidth / 2, root.innerHeight / 3, 28);
    if (onToast) {
      onToast(
        files.length === 1
          ? "Video added to Our Videos! 🎬💗"
          : `Added ${files.length} videos at once! 🎬🎀`
      );
    }

    if (addedIds.length === 1) {
      openEditModal(addedIds[0]);
    }
  }

  function populateCategorySelect(selectedId) {
    els.editCategory.innerHTML = "";
    categories.forEach((cat) => {
      const opt = document.createElement("option");
      opt.value = cat.id;
      opt.textContent = cat.name;
      els.editCategory.appendChild(opt);
    });
    els.editCategory.value = selectedId || (categories[0] && categories[0].id) || "";
  }

  function openAddLinkModal() {
    modalMode = "add-link";
    editingVideoId = null;
    pendingThumbBlob = null;
    pendingVideoBlob = null;

    els.modalTitle.textContent = "🔗 Add YouTube or External Video";
    els.urlGroup.classList.remove("hidden");
    els.editUrl.required = true;
    els.editUrl.value = "";
    els.editTitle.value = "";
    els.editCaption.value = "";
    els.editDesc.value = "";
    els.editDate.value = new Date().toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    els.editTheme.value = "rose";
    els.thumbPreview.src = HK.Art.buildVideoThumbDataUri("New Video", "Custom or YouTube Preview");
    els.replaceVideoBtn.classList.add("hidden");
    els.deleteInsideBtn.classList.add("hidden");

    const defaultCat = activeCategoryId !== "all" ? activeCategoryId : categories[0] && categories[0].id;
    populateCategorySelect(defaultCat);
    els.modal.classList.remove("hidden");
  }

  async function openEditModal(videoId) {
    const video = videos.find((v) => v.id === videoId);
    if (!video) return;

    modalMode = "edit";
    editingVideoId = videoId;
    pendingThumbBlob = null;
    pendingVideoBlob = null;

    els.modalTitle.textContent = "🎬 Customize Video Card";
    const isLink = video.sourceType === "youtube" || video.sourceType === "external";
    els.urlGroup.classList.toggle("hidden", !isLink);
    els.editUrl.required = isLink;
    els.editUrl.value = video.externalUrl || "";

    els.replaceVideoBtn.classList.toggle("hidden", isLink);
    els.deleteInsideBtn.classList.remove("hidden");

    els.thumbPreview.src = await resolveThumbSrc(video);
    els.editTitle.value = video.title || "";
    els.editCaption.value = video.caption || "";
    els.editDesc.value = video.description || "";
    els.editDate.value = video.date || "";
    els.editTheme.value = video.theme || "rose";

    populateCategorySelect(video.categoryId);
    els.modal.classList.remove("hidden");
  }

  function closeVideoModal() {
    editingVideoId = null;
    pendingThumbBlob = null;
    pendingVideoBlob = null;
    els.modal.classList.add("hidden");
  }

  async function openTheater(index) {
    theaterList = getFilteredVideos();
    if (!theaterList.length) return;
    theaterIndex = Math.max(0, Math.min(index || 0, theaterList.length - 1));

    // Pause background music so video audio is clear
    if (HK.Music && HK.Music.pause) HK.Music.pause();

    await updateTheaterView();
    els.theater.classList.remove("hidden");
  }

  function stopActivePlayback() {
    if (stopCanvasReel) {
      stopCanvasReel();
      stopCanvasReel = null;
    }
    if (els.playerContainer) {
      els.playerContainer.innerHTML = "";
    }
  }

  function closeTheater() {
    stopActivePlayback();
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    els.theater.classList.add("hidden");
  }

  async function updateTheaterView() {
    stopActivePlayback();
    const video = theaterList[theaterIndex];
    if (!video) return;

    const cat = categories.find((c) => c.id === video.categoryId);
    els.theaterCategory.textContent = `🎬 ${cat ? cat.name : "Special Video"} (${theaterIndex + 1} / ${theaterList.length})`;
    els.theaterTitle.textContent = video.title || "Special Video";
    els.theaterDate.textContent = video.date || "";
    els.theaterDate.classList.toggle("hidden", !video.date);
    els.theaterCaption.textContent = video.caption || "";
    els.theaterDesc.textContent = video.description || "";

    if (video.sourceType === "canvas-reel") {
      stopCanvasReel = HK.Art.startCanvasBirthdayReel(
        els.playerContainer,
        getRecipientName()
      );
      return;
    }

    if (video.sourceType === "youtube" && video.youtubeId) {
      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube.com/embed/${video.youtubeId}?autoplay=1&rel=0`;
      iframe.title = video.title || "YouTube Video";
      iframe.allow =
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen";
      iframe.allowFullscreen = true;
      els.playerContainer.appendChild(iframe);
      return;
    }

    const videoEl = document.createElement("video");
    videoEl.controls = true;
    videoEl.autoplay = true;
    videoEl.playsInline = true;

    if (video.sourceType === "external" && video.externalUrl) {
      videoEl.src = video.externalUrl;
    } else if (video.videoBlobId) {
      videoEl.src = await HK.Storage.getMediaUrl(video.videoBlobId);
    }

    els.playerContainer.appendChild(videoEl);
  }

  function stepTheater(delta) {
    if (!theaterList.length) return;
    theaterIndex = (theaterIndex + delta + theaterList.length) % theaterList.length;
    updateTheaterView();
  }

  function addCategory() {
    const name = root.prompt("Name your new video category 🎬:", "Funny Moments 💕");
    if (!name || !name.trim()) return;
    const cat = {
      id: HK.Storage.generateId("vcat"),
      name: name.trim().slice(0, 36),
    };
    categories.push(cat);
    activeCategoryId = cat.id;
    persistAll();
    render();
    if (onToast) onToast(`Category "${cat.name}" created! 🎬`);
  }

  function renameCategory() {
    if (activeCategoryId === "all") return;
    const cat = categories.find((c) => c.id === activeCategoryId);
    if (!cat) return;
    const next = root.prompt("Rename video category:", cat.name);
    if (!next || !next.trim()) return;
    cat.name = next.trim().slice(0, 36);
    persistAll();
    render();
    if (onToast) onToast("Category renamed ✨");
  }

  function deleteCategory() {
    if (activeCategoryId === "all" || categories.length <= 1) return;
    const cat = categories.find((c) => c.id === activeCategoryId);
    if (!cat) return;
    if (!root.confirm(`Delete category "${cat.name}"? Videos inside will move to the first category.`)) return;
    categories = categories.filter((c) => c.id !== activeCategoryId);
    const fallbackId = categories[0].id;
    videos.forEach((v) => {
      if (v.categoryId === activeCategoryId) v.categoryId = fallbackId;
    });
    activeCategoryId = "all";
    persistAll();
    render();
    if (onToast) onToast("Category removed 🌸");
  }

  function setState(nextCategories, nextVideos) {
    categories = Array.isArray(nextCategories) ? nextCategories : [];
    videos = Array.isArray(nextVideos) ? nextVideos : [];
    activeCategoryId = "all";
    render();
  }

  function getState() {
    return { videoCategories: categories, videos };
  }

  function init(initialData, toastFn, recipientNameGetter) {
    categories = initialData.videoCategories || [];
    videos = initialData.videos || [];
    onToast = toastFn;
    if (recipientNameGetter) getRecipientName = recipientNameGetter;

    els = {
      dropZone: document.getElementById("videoDropZone"),
      uploadInput: document.getElementById("videoUploadInput"),
      uploadBtn: document.getElementById("triggerVideoUploadBtn"),
      addLinkBtn: document.getElementById("addVideoLinkBtn"),
      catTabs: document.getElementById("videoCategoryTabs"),
      addCatBtn: document.getElementById("addVideoCatBtn"),
      renameCatBtn: document.getElementById("renameVideoCatBtn"),
      deleteCatBtn: document.getElementById("deleteVideoCatBtn"),
      countLabel: document.getElementById("videoCountLabel"),
      grid: document.getElementById("videoGalleryGrid"),
      emptyState: document.getElementById("videoEmptyState"),

      modal: document.getElementById("videoModal"),
      modalTitle: document.getElementById("videoModalTitle"),
      form: document.getElementById("videoForm"),
      urlGroup: document.getElementById("videoSourceUrlGroup"),
      editUrl: document.getElementById("editVideoUrl"),
      thumbPreview: document.getElementById("editVideoThumbPreview"),
      customThumbInput: document.getElementById("customVideoThumbInput"),
      customThumbBtn: document.getElementById("triggerCustomThumbBtn"),
      replaceVideoInput: document.getElementById("replaceVideoFileInput"),
      replaceVideoBtn: document.getElementById("triggerReplaceVideoBtn"),
      editTitle: document.getElementById("editVideoTitle"),
      editCaption: document.getElementById("editVideoCaption"),
      editCategory: document.getElementById("editVideoCategory"),
      editDate: document.getElementById("editVideoDate"),
      editTheme: document.getElementById("editVideoTheme"),
      editDesc: document.getElementById("editVideoDesc"),
      deleteInsideBtn: document.getElementById("deleteVideoInsideModalBtn"),

      theater: document.getElementById("videoLightbox"),
      theaterCategory: document.getElementById("videoTheaterCategory"),
      playerContainer: document.getElementById("videoPlayerContainer"),
      theaterTitle: document.getElementById("videoTheaterTitle"),
      theaterDate: document.getElementById("videoTheaterDate"),
      theaterCaption: document.getElementById("videoTheaterCaption"),
      theaterDesc: document.getElementById("videoTheaterDesc"),
      fullscreenBtn: document.getElementById("videoFullscreenBtn"),
      theaterEditBtn: document.getElementById("videoTheaterEditBtn"),
      theaterCloseBtn: document.getElementById("videoTheaterCloseBtn"),
      prevBtn: document.getElementById("videoPrevBtn"),
      nextBtn: document.getElementById("videoNextBtn"),
    };

    // Upload & dropzone
    els.uploadBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      els.uploadInput.click();
    });
    els.addLinkBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      openAddLinkModal();
    });
    els.dropZone.addEventListener("click", () => els.uploadInput.click());
    els.dropZone.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        els.uploadInput.click();
      }
    });
    els.uploadInput.addEventListener("change", (ev) => {
      handleVideoFiles(ev.target.files);
      ev.target.value = "";
    });

    ["dragenter", "dragover"].forEach((evt) => {
      els.dropZone.addEventListener(evt, (ev) => {
        ev.preventDefault();
        els.dropZone.classList.add("drag-over");
      });
    });
    ["dragleave", "drop"].forEach((evt) => {
      els.dropZone.addEventListener(evt, (ev) => {
        ev.preventDefault();
        els.dropZone.classList.remove("drag-over");
      });
    });
    els.dropZone.addEventListener("drop", (ev) => {
      if (ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files.length) {
        handleVideoFiles(ev.dataTransfer.files);
      }
    });

    // Categories
    els.addCatBtn.addEventListener("click", addCategory);
    els.renameCatBtn.addEventListener("click", renameCategory);
    els.deleteCatBtn.addEventListener("click", deleteCategory);

    // Custom thumbnail preview on upload or YouTube link paste
    els.customThumbBtn.addEventListener("click", () => els.customThumbInput.click());
    els.customThumbInput.addEventListener("change", (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file || !file.type.startsWith("image/")) return;
      pendingThumbBlob = file;
      els.thumbPreview.src = URL.createObjectURL(file);
      ev.target.value = "";
    });

    els.replaceVideoBtn.addEventListener("click", () => els.replaceVideoInput.click());
    els.replaceVideoInput.addEventListener("change", async (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file || !file.type.startsWith("video/")) return;
      pendingVideoBlob = file;
      if (!pendingThumbBlob) {
        const snap = await captureVideoThumbnail(file);
        if (snap) {
          pendingThumbBlob = snap;
          els.thumbPreview.src = URL.createObjectURL(snap);
        }
      }
      if (onToast) onToast("Replacement video ready—click Save Video! 🎬");
      ev.target.value = "";
    });

    els.editUrl.addEventListener("input", () => {
      const ytId = HK.Storage.parseYouTubeId(els.editUrl.value);
      if (ytId && !pendingThumbBlob) {
        els.thumbPreview.src = `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
      }
    });

    els.form.addEventListener("submit", async (ev) => {
      ev.preventDefault();

      const rawUrl = els.editUrl.value.trim();
      const ytId = rawUrl ? HK.Storage.parseYouTubeId(rawUrl) : null;

      if (modalMode === "add-link") {
        if (!HK.Storage.isSafeHttpUrl(rawUrl)) {
          if (onToast) onToast("Please enter a valid YouTube or http(s) video URL 🔗");
          return;
        }
        const thumbBlobId = pendingThumbBlob ? await HK.Storage.putMedia(pendingThumbBlob) : "";
        const item = {
          id: HK.Storage.generateId("video"),
          title: els.editTitle.value.trim() || "Special Video",
          caption: els.editCaption.value.trim(),
          description: els.editDesc.value.trim(),
          categoryId: els.editCategory.value,
          date: els.editDate.value.trim(),
          theme: els.editTheme.value,
          sourceType: ytId ? "youtube" : "external",
          externalUrl: rawUrl,
          youtubeId: ytId || "",
          thumbBlobId,
          thumbDataUri: !thumbBlobId && !ytId
            ? HK.Art.buildVideoThumbDataUri(els.editTitle.value.trim(), "External Video Link")
            : "",
          isSample: false,
        };
        videos.unshift(item);
        await persistAll();
        closeVideoModal();
        render();
        HK.Effects.burstConfetti(root.innerWidth / 2, root.innerHeight / 3, 24);
        if (onToast) onToast("Video link added! 🎬💗");
        return;
      }

      const existing = videos.find((v) => v.id === editingVideoId);
      if (!existing) return;

      if (existing.sourceType === "youtube" || existing.sourceType === "external") {
        if (!HK.Storage.isSafeHttpUrl(rawUrl)) {
          if (onToast) onToast("Please enter a valid YouTube or http(s) video URL 🔗");
          return;
        }
        existing.externalUrl = rawUrl;
        existing.youtubeId = ytId || "";
        existing.sourceType = ytId ? "youtube" : "external";
      } else if (pendingVideoBlob) {
        if (existing.videoBlobId) await HK.Storage.deleteMedia(existing.videoBlobId);
        existing.videoBlobId = await HK.Storage.putMedia(pendingVideoBlob);
        existing.sourceType = "upload";
        existing.isSample = false;
      }

      if (pendingThumbBlob) {
        if (existing.thumbBlobId) await HK.Storage.deleteMedia(existing.thumbBlobId);
        existing.thumbBlobId = await HK.Storage.putMedia(pendingThumbBlob);
        existing.thumbDataUri = "";
      }

      existing.title = els.editTitle.value.trim() || "Special Video";
      existing.caption = els.editCaption.value.trim();
      existing.categoryId = els.editCategory.value;
      existing.date = els.editDate.value.trim();
      existing.theme = els.editTheme.value;
      existing.description = els.editDesc.value.trim();

      await persistAll();
      closeVideoModal();
      render();
      if (!els.theater.classList.contains("hidden")) {
        updateTheaterView();
      }
      if (onToast) onToast("Video updated! 🎬✨");
    });

    els.deleteInsideBtn.addEventListener("click", async () => {
      const id = editingVideoId;
      closeVideoModal();
      await deleteVideo(id);
    });

    // Theater controls
    els.prevBtn.addEventListener("click", () => stepTheater(-1));
    els.nextBtn.addEventListener("click", () => stepTheater(1));
    els.theaterCloseBtn.addEventListener("click", closeTheater);
    els.theaterEditBtn.addEventListener("click", () => {
      const current = theaterList[theaterIndex];
      if (current) openEditModal(current.id);
    });
    els.fullscreenBtn.addEventListener("click", () => {
      const el = els.playerContainer;
      if (el.requestFullscreen) {
        el.requestFullscreen().catch(() => {});
      }
    });
    els.theater.addEventListener("click", (ev) => {
      if (ev.target === els.theater) closeTheater();
    });

    root.addEventListener("keydown", (ev) => {
      if (els.theater.classList.contains("hidden")) return;
      if (ev.key === "Escape") closeTheater();
    });

    render();
  }

  HK.Videos = {
    init,
    setState,
    getState,
  };
})(window);
