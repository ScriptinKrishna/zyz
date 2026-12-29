/* ==========================================================================
   Our Memories – Customizable Photo Gallery & Fullscreen Slideshow Lightbox
   ========================================================================== */
(function (root) {
  "use strict";

  const HK = (root.HKScrapbook = root.HKScrapbook || {});

  let albums = [];
  let photos = [];
  let activeAlbumId = "all";
  let currentLayout = "polaroid";
  let onToast = null;
  let onConfigPatch = null;

  let editingPhotoId = null;
  let pendingReplacementBlob = null;

  let lightboxList = [];
  let lightboxIndex = 0;
  let slideshowTimer = null;

  let dragSourcePhotoId = null;
  let renderSeq = 0;
  let els = {};

  async function resolvePhotoSrc(photo) {
    if (photo.blobId) {
      const url = await HK.Storage.getMediaUrl(photo.blobId);
      if (url) return url;
    }
    return photo.dataUri || HK.Art.buildArtCardDataUri("picnic");
  }

  function getFilteredPhotos() {
    if (activeAlbumId === "all") return photos;
    return photos.filter((p) => p.albumId === activeAlbumId);
  }

  async function persistAll() {
    await HK.Storage.saveState("photoAlbums", albums);
    await HK.Storage.saveState("photos", photos);
  }

  function renderAlbumTabs() {
    if (!els.albumTabs) return;
    els.albumTabs.innerHTML = "";

    const allTab = document.createElement("button");
    allTab.type = "button";
    allTab.className = "album-tab" + (activeAlbumId === "all" ? " active" : "");
    allTab.textContent = `🌸 All Memories (${photos.length})`;
    allTab.addEventListener("click", () => {
      activeAlbumId = "all";
      render();
    });
    els.albumTabs.appendChild(allTab);

    albums.forEach((alb) => {
      const count = photos.filter((p) => p.albumId === alb.id).length;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "album-tab" + (activeAlbumId === alb.id ? " active" : "");
      btn.textContent = `${alb.name} (${count})`;
      btn.addEventListener("click", () => {
        activeAlbumId = alb.id;
        render();
      });
      els.albumTabs.appendChild(btn);
    });

    const isCustomSelected = activeAlbumId !== "all";
    els.renameAlbumBtn.classList.toggle("hidden", !isCustomSelected);
    els.deleteAlbumBtn.classList.toggle("hidden", !isCustomSelected || albums.length <= 1);
  }

  function syncLayoutButtons() {
    els.layoutBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.layout === currentLayout);
    });
    els.grid.className = `photo-gallery layout-${currentLayout}`;
  }

  function movePhotoOrder(photoId, delta) {
    const filtered = getFilteredPhotos();
    const posInFiltered = filtered.findIndex((p) => p.id === photoId);
    const targetFiltered = filtered[posInFiltered + delta];
    if (!targetFiltered) return;

    const idxA = photos.findIndex((p) => p.id === photoId);
    const idxB = photos.findIndex((p) => p.id === targetFiltered.id);
    if (idxA < 0 || idxB < 0) return;

    const tmp = photos[idxA];
    photos[idxA] = photos[idxB];
    photos[idxB] = tmp;
    persistAll();
    renderGalleryGrid();
  }

  function reorderByDrop(sourceId, targetId) {
    if (!sourceId || !targetId || sourceId === targetId) return;
    const fromIdx = photos.findIndex((p) => p.id === sourceId);
    const toIdx = photos.findIndex((p) => p.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;

    const [moved] = photos.splice(fromIdx, 1);
    photos.splice(toIdx, 0, moved);
    persistAll();
    renderGalleryGrid();
    if (onToast) onToast("Photo order updated! ✨");
  }

  async function deletePhoto(photoId) {
    const idx = photos.findIndex((p) => p.id === photoId);
    if (idx < 0) return;
    const [removed] = photos.splice(idx, 1);
    if (removed.blobId) {
      await HK.Storage.deleteMedia(removed.blobId);
    }
    await persistAll();
    render();
    if (onToast) onToast("Memory removed from gallery 🌸");
  }

  async function renderGalleryGrid() {
    if (!els.grid) return;
    const seq = ++renderSeq;
    const list = getFilteredPhotos();
    els.countLabel.textContent = `${list.length} ${list.length === 1 ? "photo" : "photos"}`;
    els.emptyState.classList.toggle("hidden", list.length > 0);

    const resolvedSrcs = await Promise.all(list.map((photo) => resolvePhotoSrc(photo)));
    if (seq !== renderSeq) return;

    els.grid.innerHTML = "";

    for (let i = 0; i < list.length; i++) {
      const photo = list[i];
      const card = document.createElement("article");
      card.className = `photo-card frame-${photo.frame || "classic"}`;
      card.draggable = true;
      card.dataset.photoId = photo.id;

      // Drag & Drop Reorder
      card.addEventListener("dragstart", (ev) => {
        dragSourcePhotoId = photo.id;
        card.classList.add("dragging");
        if (ev.dataTransfer) {
          ev.dataTransfer.effectAllowed = "move";
          ev.dataTransfer.setData("text/plain", photo.id);
        }
      });
      card.addEventListener("dragend", () => {
        card.classList.remove("dragging");
        dragSourcePhotoId = null;
        els.grid.querySelectorAll(".drag-target").forEach((n) => n.classList.remove("drag-target"));
      });
      card.addEventListener("dragover", (ev) => {
        if (!dragSourcePhotoId || dragSourcePhotoId === photo.id) return;
        ev.preventDefault();
        card.classList.add("drag-target");
      });
      card.addEventListener("dragleave", () => card.classList.remove("drag-target"));
      card.addEventListener("drop", (ev) => {
        ev.preventDefault();
        card.classList.remove("drag-target");
        reorderByDrop(dragSourcePhotoId, photo.id);
      });

      const tape = document.createElement("div");
      tape.className = "photo-tape";
      card.appendChild(tape);

      const stickerChar = HK.Art.STICKERS[photo.sticker];
      if (stickerChar) {
        const badge = document.createElement("span");
        badge.className = "photo-sticker-badge";
        badge.textContent = stickerChar;
        badge.setAttribute("aria-hidden", "true");
        card.appendChild(badge);
      }

      const thumbWrap = document.createElement("div");
      thumbWrap.className = "photo-thumb-wrap";
      const img = document.createElement("img");
      img.alt = photo.caption || "Birthday memory photo";
      img.loading = "lazy";
      img.src = resolvedSrcs[i];
      thumbWrap.appendChild(img);
      thumbWrap.addEventListener("click", () => openLightbox(i));
      card.appendChild(thumbWrap);

      const body = document.createElement("div");
      body.className = "photo-card-body";

      const metaLine = document.createElement("div");
      metaLine.className = "photo-meta-line";
      const caption = document.createElement("h3");
      caption.className = "photo-caption";
      caption.textContent = photo.caption || "Sweet Memory";
      metaLine.appendChild(caption);

      if (photo.date) {
        const dateEl = document.createElement("span");
        dateEl.className = "date-badge";
        dateEl.textContent = photo.date;
        metaLine.appendChild(dateEl);
      }
      body.appendChild(metaLine);

      if (photo.description) {
        const desc = document.createElement("p");
        desc.className = "photo-desc-preview";
        desc.textContent = photo.description;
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
      leftBtn.title = "Move earlier";
      leftBtn.disabled = i === 0;
      leftBtn.addEventListener("click", () => movePhotoOrder(photo.id, -1));

      const rightBtn = document.createElement("button");
      rightBtn.type = "button";
      rightBtn.className = "tiny-icon-btn";
      rightBtn.textContent = "→";
      rightBtn.title = "Move later";
      rightBtn.disabled = i === list.length - 1;
      rightBtn.addEventListener("click", () => movePhotoOrder(photo.id, 1));

      moveGroup.append(leftBtn, rightBtn);

      const editGroup = document.createElement("div");
      editGroup.className = "card-action-group";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "tiny-icon-btn";
      editBtn.textContent = "✏️ Edit";
      editBtn.addEventListener("click", () => openEditModal(photo.id));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "tiny-icon-btn danger";
      delBtn.textContent = "🗑️";
      delBtn.title = "Delete photo";
      delBtn.addEventListener("click", () => deletePhoto(photo.id));

      editGroup.append(editBtn, delBtn);
      actionsBar.append(moveGroup, editGroup);
      body.appendChild(actionsBar);
      card.appendChild(body);
      els.grid.appendChild(card);
    }
  }

  function render() {
    renderAlbumTabs();
    syncLayoutButtons();
    renderGalleryGrid();
  }

  async function handlePhotoFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
    if (!files.length) {
      if (onToast) onToast("Please choose valid image files (JPG, PNG, WebP, GIF) 🌸");
      return;
    }

    const defaultAlbumId =
      activeAlbumId !== "all" ? activeAlbumId : (albums[0] && albums[0].id) || "album_dates";
    const todayStr = new Date().toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    const stickerKeys = ["bow", "heart", "cherry", "kitty", "sparkle", "flower", "strawberry"];
    const frameKeys = ["classic", "gingham", "lace", "ribbon", "dream"];

    const addedIds = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const blobId = await HK.Storage.putMedia(file);
      const niceCaption = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " ") || "Cute Memory";
      const item = {
        id: HK.Storage.generateId("photo"),
        caption: niceCaption,
        date: todayStr,
        description: "",
        albumId: defaultAlbumId,
        sticker: stickerKeys[(photos.length + i) % stickerKeys.length],
        frame: frameKeys[(photos.length + i) % frameKeys.length],
        blobId,
        isSample: false,
      };
      photos.unshift(item);
      addedIds.push(item.id);
    }

    await persistAll();
    render();
    HK.Effects.burstConfetti(root.innerWidth / 2, root.innerHeight / 3, 28);
    if (onToast) {
      onToast(
        files.length === 1
          ? "Photo added to Our Memories! 📸💗"
          : `Added ${files.length} photos at once! 📸🎀`
      );
    }

    // If single upload, immediately open editor so user can customize caption/sticker right away
    if (addedIds.length === 1) {
      openEditModal(addedIds[0]);
    }
  }

  async function openEditModal(photoId) {
    const photo = photos.find((p) => p.id === photoId);
    if (!photo) return;
    editingPhotoId = photoId;
    pendingReplacementBlob = null;

    els.editPreview.src = await resolvePhotoSrc(photo);
    els.editCaption.value = photo.caption || "";
    els.editDate.value = photo.date || "";
    els.editDesc.value = photo.description || "";
    els.editSticker.value = photo.sticker || "bow";
    els.editFrame.value = photo.frame || "classic";

    els.editAlbum.innerHTML = "";
    albums.forEach((alb) => {
      const opt = document.createElement("option");
      opt.value = alb.id;
      opt.textContent = alb.name;
      els.editAlbum.appendChild(opt);
    });
    els.editAlbum.value = photo.albumId || (albums[0] && albums[0].id) || "";

    els.editModal.classList.remove("hidden");
  }

  function closeEditModal() {
    editingPhotoId = null;
    pendingReplacementBlob = null;
    els.editModal.classList.add("hidden");
  }

  async function openLightbox(startIndex) {
    lightboxList = getFilteredPhotos();
    if (!lightboxList.length) return;
    lightboxIndex = Math.max(0, Math.min(startIndex || 0, lightboxList.length - 1));
    await updateLightboxView();
    els.lightbox.classList.remove("hidden");
  }

  function closeLightbox() {
    stopSlideshow();
    els.lightbox.classList.add("hidden");
  }

  async function updateLightboxView() {
    const photo = lightboxList[lightboxIndex];
    if (!photo) return;
    els.lbCounter.textContent = `${lightboxIndex + 1} / ${lightboxList.length}`;
    els.lbImg.src = await resolvePhotoSrc(photo);
    els.lbImg.alt = photo.caption || "Memory photo";
    els.lbCaption.textContent = photo.caption || "Sweet Memory";
    els.lbDate.textContent = photo.date || "";
    els.lbDate.classList.toggle("hidden", !photo.date);
    els.lbDesc.textContent = photo.description || "";
    els.lbSticker.textContent = HK.Art.STICKERS[photo.sticker] || "";
  }

  function stepLightbox(delta) {
    if (!lightboxList.length) return;
    lightboxIndex = (lightboxIndex + delta + lightboxList.length) % lightboxList.length;
    updateLightboxView();
  }

  function toggleSlideshow() {
    if (slideshowTimer) {
      stopSlideshow();
    } else {
      els.lbSlideshowBtn.textContent = "⏸ Pause Slideshow";
      slideshowTimer = setInterval(() => stepLightbox(1), 3200);
    }
  }

  function stopSlideshow() {
    if (slideshowTimer) {
      clearInterval(slideshowTimer);
      slideshowTimer = null;
    }
    if (els.lbSlideshowBtn) {
      els.lbSlideshowBtn.textContent = "▶ Auto Slideshow";
    }
  }

  function addAlbum() {
    const name = root.prompt("Name your new photo album 🎀:", "Birthday Party 🎂");
    if (!name || !name.trim()) return;
    const newAlb = {
      id: HK.Storage.generateId("album"),
      name: name.trim().slice(0, 36),
    };
    albums.push(newAlb);
    activeAlbumId = newAlb.id;
    persistAll();
    render();
    if (onToast) onToast(`Album "${newAlb.name}" created! 🎀`);
  }

  function renameActiveAlbum() {
    if (activeAlbumId === "all") return;
    const alb = albums.find((a) => a.id === activeAlbumId);
    if (!alb) return;
    const next = root.prompt("Rename album:", alb.name);
    if (!next || !next.trim()) return;
    alb.name = next.trim().slice(0, 36);
    persistAll();
    render();
    if (onToast) onToast("Album renamed ✨");
  }

  function deleteActiveAlbum() {
    if (activeAlbumId === "all" || albums.length <= 1) return;
    const alb = albums.find((a) => a.id === activeAlbumId);
    if (!alb) return;
    if (!root.confirm(`Delete album "${alb.name}"? Photos inside will move to your first album.`)) return;
    albums = albums.filter((a) => a.id !== activeAlbumId);
    const fallbackId = albums[0].id;
    photos.forEach((p) => {
      if (p.albumId === activeAlbumId) p.albumId = fallbackId;
    });
    activeAlbumId = "all";
    persistAll();
    render();
    if (onToast) onToast("Album removed 🌸");
  }

  function setState(nextAlbums, nextPhotos, layout) {
    albums = Array.isArray(nextAlbums) ? nextAlbums : [];
    photos = Array.isArray(nextPhotos) ? nextPhotos : [];
    currentLayout = layout || "polaroid";
    activeAlbumId = "all";
    render();
  }

  function getState() {
    return { photoAlbums: albums, photos };
  }

  function init(initialData, toastFn, configPatchFn) {
    albums = initialData.photoAlbums || [];
    photos = initialData.photos || [];
    currentLayout = initialData.layout || "polaroid";
    onToast = toastFn;
    onConfigPatch = configPatchFn;

    els = {
      dropZone: document.getElementById("photoDropZone"),
      uploadInput: document.getElementById("photoUploadInput"),
      uploadBtn: document.getElementById("triggerPhotoUploadBtn"),
      albumTabs: document.getElementById("photoAlbumTabs"),
      addAlbumBtn: document.getElementById("addPhotoAlbumBtn"),
      renameAlbumBtn: document.getElementById("renamePhotoAlbumBtn"),
      deleteAlbumBtn: document.getElementById("deletePhotoAlbumBtn"),
      layoutBtns: Array.from(document.querySelectorAll(".layout-btn")),
      countLabel: document.getElementById("photoCountLabel"),
      openSlideshowBtn: document.getElementById("openSlideshowBtn"),
      grid: document.getElementById("photoGalleryGrid"),
      emptyState: document.getElementById("photoEmptyState"),

      editModal: document.getElementById("photoEditModal"),
      editForm: document.getElementById("photoEditForm"),
      editPreview: document.getElementById("editPhotoPreview"),
      replaceInput: document.getElementById("replacePhotoInput"),
      replaceBtn: document.getElementById("triggerReplacePhotoBtn"),
      editCaption: document.getElementById("editPhotoCaption"),
      editDate: document.getElementById("editPhotoDate"),
      editAlbum: document.getElementById("editPhotoAlbum"),
      editDesc: document.getElementById("editPhotoDesc"),
      editSticker: document.getElementById("editPhotoSticker"),
      editFrame: document.getElementById("editPhotoFrame"),
      deleteInsideBtn: document.getElementById("deletePhotoInsideModalBtn"),

      lightbox: document.getElementById("photoLightbox"),
      lbCounter: document.getElementById("lightboxCounter"),
      lbImg: document.getElementById("lightboxImg"),
      lbCaption: document.getElementById("lightboxCaption"),
      lbDate: document.getElementById("lightboxDate"),
      lbDesc: document.getElementById("lightboxDesc"),
      lbSticker: document.getElementById("lightboxStickerBadge"),
      lbPrevBtn: document.getElementById("lightboxPrevBtn"),
      lbNextBtn: document.getElementById("lightboxNextBtn"),
      lbCloseBtn: document.getElementById("lightboxCloseBtn"),
      lbEditBtn: document.getElementById("lightboxEditBtn"),
      lbSlideshowBtn: document.getElementById("lightboxSlideshowBtn"),
    };

    // Upload triggers
    els.uploadBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      els.uploadInput.click();
    });
    els.dropZone.addEventListener("click", () => els.uploadInput.click());
    els.dropZone.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        els.uploadInput.click();
      }
    });
    els.uploadInput.addEventListener("change", (ev) => {
      handlePhotoFiles(ev.target.files);
      ev.target.value = "";
    });

    // Dropzone drag events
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
        handlePhotoFiles(ev.dataTransfer.files);
      }
    });

    // Albums
    els.addAlbumBtn.addEventListener("click", addAlbum);
    els.renameAlbumBtn.addEventListener("click", renameActiveAlbum);
    els.deleteAlbumBtn.addEventListener("click", deleteActiveAlbum);

    // Layout switcher
    els.layoutBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        currentLayout = btn.dataset.layout;
        syncLayoutButtons();
        if (onConfigPatch) onConfigPatch({ photoLayout: currentLayout });
      });
    });

    // Edit modal handlers
    els.replaceBtn.addEventListener("click", () => els.replaceInput.click());
    els.replaceInput.addEventListener("change", (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file || !file.type.startsWith("image/")) return;
      pendingReplacementBlob = file;
      const previewUrl = URL.createObjectURL(file);
      els.editPreview.src = previewUrl;
      ev.target.value = "";
    });

    els.editForm.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const photo = photos.find((p) => p.id === editingPhotoId);
      if (!photo) return;

      if (pendingReplacementBlob) {
        if (photo.blobId) await HK.Storage.deleteMedia(photo.blobId);
        photo.blobId = await HK.Storage.putMedia(pendingReplacementBlob);
        delete photo.dataUri;
        photo.isSample = false;
      }

      photo.caption = els.editCaption.value.trim() || "Sweet Memory";
      photo.date = els.editDate.value.trim();
      photo.albumId = els.editAlbum.value;
      photo.description = els.editDesc.value.trim();
      photo.sticker = els.editSticker.value;
      photo.frame = els.editFrame.value;

      await persistAll();
      closeEditModal();
      render();
      if (!els.lightbox.classList.contains("hidden")) {
        updateLightboxView();
      }
      if (onToast) onToast("Memory saved! 📸💗");
    });

    els.deleteInsideBtn.addEventListener("click", async () => {
      const id = editingPhotoId;
      closeEditModal();
      await deletePhoto(id);
    });

    // Lightbox handlers
    els.openSlideshowBtn.addEventListener("click", () => openLightbox(0));
    els.lbPrevBtn.addEventListener("click", () => stepLightbox(-1));
    els.lbNextBtn.addEventListener("click", () => stepLightbox(1));
    els.lbCloseBtn.addEventListener("click", closeLightbox);
    els.lbSlideshowBtn.addEventListener("click", toggleSlideshow);
    els.lbEditBtn.addEventListener("click", () => {
      const current = lightboxList[lightboxIndex];
      if (current) openEditModal(current.id);
    });
    els.lightbox.addEventListener("click", (ev) => {
      if (ev.target === els.lightbox) closeLightbox();
    });

    root.addEventListener("keydown", (ev) => {
      if (els.lightbox.classList.contains("hidden")) return;
      if (ev.key === "ArrowLeft") stepLightbox(-1);
      else if (ev.key === "ArrowRight") stepLightbox(1);
      else if (ev.key === "Escape") closeLightbox();
    });

    render();
  }

  async function addPhotoFromBlob(blob, caption) {
    if (!blob) return;
    const defaultAlbumId =
      activeAlbumId !== "all" ? activeAlbumId : (albums[0] && albums[0].id) || "album_dates";
    const todayStr = new Date().toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const blobId = await HK.Storage.putMedia(blob);
    photos.unshift({
      id: HK.Storage.generateId("photo"),
      caption: caption || "Polaroid Selfie 🎀",
      date: todayStr,
      description: "Snapped in the Kawaii Photo Booth 📷",
      albumId: defaultAlbumId,
      sticker: "bow",
      frame: "classic",
      blobId,
      isSample: false,
    });
    await persistAll();
    render();
  }

  HK.Gallery = {
    init,
    setState,
    getState,
    openEditModal,
    addPhotoFromBlob,
  };
})(window);
