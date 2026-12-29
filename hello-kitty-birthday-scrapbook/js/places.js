/* ==========================================================================
   Places We've Met & Visited
   ========================================================================== */
(function (root) {
  "use strict";

  const HK = (root.HKScrapbook = root.HKScrapbook || {});

  let places = [];
  let editingPlaceId = null;
  let pendingPhotoBlob = null;
  let els = {};

  async function persist() {
    await HK.Storage.saveState("places", places);
  }

  async function resolvePlacePhoto(place) {
    if (place.blobId) {
      const url = await HK.Storage.getMediaUrl(place.blobId);
      if (url) return url;
    }
    return place.dataUri || HK.Art.buildArtCardDataUri("sakura");
  }

  async function render() {
    if (!els.grid) return;
    const srcs = await Promise.all(places.map((p) => resolvePlacePhoto(p)));
    els.grid.innerHTML = "";

    places.forEach((place, idx) => {
      const card = document.createElement("article");
      card.className = "place-card";

      const photoWrap = document.createElement("div");
      photoWrap.className = "place-photo-wrap";

      const img = document.createElement("img");
      img.src = srcs[idx];
      img.alt = place.name || "Special place";
      img.loading = "lazy";
      photoWrap.appendChild(img);

      if (place.tag) {
        const tagPill = document.createElement("span");
        tagPill.className = "place-tag-pill";
        tagPill.textContent = place.tag;
        photoWrap.appendChild(tagPill);
      }

      card.appendChild(photoWrap);

      const body = document.createElement("div");
      body.className = "place-card-body";

      const titleRow = document.createElement("div");
      titleRow.className = "photo-meta-line";
      const h3 = document.createElement("h3");
      h3.className = "place-title";
      h3.textContent = place.name || "Special Spot";
      titleRow.appendChild(h3);

      if (place.date) {
        const dBadge = document.createElement("span");
        dBadge.className = "date-badge";
        dBadge.textContent = place.date;
        titleRow.appendChild(dBadge);
      }
      body.appendChild(titleRow);

      const mem = document.createElement("p");
      mem.className = "place-memory";
      mem.textContent = place.memory || "";
      body.appendChild(mem);

      const actions = document.createElement("div");
      actions.className = "card-actions-bar";

      const leftGroup = document.createElement("div");
      leftGroup.className = "card-action-group";
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "tiny-icon-btn";
      editBtn.textContent = "✏️ Edit";
      editBtn.addEventListener("click", () => openModal(place.id));
      leftGroup.appendChild(editBtn);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "tiny-icon-btn danger";
      delBtn.textContent = "🗑️";
      delBtn.addEventListener("click", () => deletePlace(place.id));

      actions.append(leftGroup, delBtn);
      body.appendChild(actions);
      card.appendChild(body);
      els.grid.appendChild(card);
    });
  }

  async function deletePlace(placeId) {
    const idx = places.findIndex((p) => p.id === placeId);
    if (idx < 0) return;
    const [removed] = places.splice(idx, 1);
    if (removed.blobId) await HK.Storage.deleteMedia(removed.blobId);
    await persist();
    render();
  }

  async function openModal(placeId) {
    editingPlaceId = placeId || null;
    pendingPhotoBlob = null;
    const existing = places.find((p) => p.id === placeId);

    els.modalTitle.textContent = existing ? "✏️ Edit Place" : "📍 Add a Special Place";
    els.inputName.value = existing ? existing.name : "";
    els.inputDate.value = existing ? existing.date || "" : "";
    els.inputTag.value = existing ? existing.tag || "" : "📍 Special Spot";
    els.inputMemory.value = existing ? existing.memory || "" : "";
    els.photoPreview.src = existing ? await resolvePlacePhoto(existing) : HK.Art.buildArtCardDataUri("sakura");
    els.deleteInsideBtn.classList.toggle("hidden", !existing);
    els.modal.classList.remove("hidden");
  }

  function closeModal() {
    editingPlaceId = null;
    pendingPhotoBlob = null;
    els.modal.classList.add("hidden");
  }

  function setState(nextPlaces) {
    places = Array.isArray(nextPlaces) ? nextPlaces : [];
    render();
  }

  function getState() {
    return places;
  }

  function init(initialPlaces) {
    places = Array.isArray(initialPlaces) ? initialPlaces : [];

    els = {
      grid: document.getElementById("placesGrid"),
      addBtn: document.getElementById("addPlaceBtn"),
      modal: document.getElementById("placeModal"),
      modalTitle: document.getElementById("placeModalTitle"),
      form: document.getElementById("placeForm"),
      inputName: document.getElementById("inputPlaceName"),
      inputDate: document.getElementById("inputPlaceDate"),
      inputTag: document.getElementById("inputPlaceTag"),
      inputMemory: document.getElementById("inputPlaceMemory"),
      photoPreview: document.getElementById("placePhotoPreview"),
      photoInput: document.getElementById("placePhotoInput"),
      triggerPhotoBtn: document.getElementById("triggerPlacePhotoBtn"),
      deleteInsideBtn: document.getElementById("deletePlaceInsideBtn"),
    };

    if (!els.grid) return;

    els.addBtn.addEventListener("click", () => openModal(null));
    els.triggerPhotoBtn.addEventListener("click", () => els.photoInput.click());
    els.photoInput.addEventListener("change", (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file || !file.type.startsWith("image/")) return;
      pendingPhotoBlob = file;
      els.photoPreview.src = URL.createObjectURL(file);
      ev.target.value = "";
    });

    els.form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const existing = places.find((p) => p.id === editingPlaceId);
      let blobId = existing ? existing.blobId || "" : "";
      if (pendingPhotoBlob) {
        if (blobId) await HK.Storage.deleteMedia(blobId);
        blobId = await HK.Storage.putMedia(pendingPhotoBlob);
      }

      const item = {
        id: editingPlaceId || HK.Storage.generateId("place"),
        name: els.inputName.value.trim() || "Special Spot",
        date: els.inputDate.value.trim(),
        tag: els.inputTag.value.trim(),
        memory: els.inputMemory.value.trim(),
        blobId,
        dataUri: blobId ? "" : (existing && existing.dataUri) || HK.Art.buildArtCardDataUri("sakura"),
      };

      if (existing) {
        const idx = places.findIndex((p) => p.id === editingPlaceId);
        if (idx >= 0) places[idx] = item;
      } else {
        places.unshift(item);
      }

      await persist();
      closeModal();
      render();
    });

    els.deleteInsideBtn.addEventListener("click", async () => {
      const id = editingPlaceId;
      closeModal();
      if (id) await deletePlace(id);
    });

    render();
  }

  HK.Places = {
    init,
    setState,
    getState,
  };
})(window);
