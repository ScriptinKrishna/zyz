/* ==========================================================================
   Personal Love Notes & Birthday Wishes Wall
   ========================================================================== */
(function (root) {
  "use strict";

  const HK = (root.HKScrapbook = root.HKScrapbook || {});

  let notes = [];
  let editingNoteId = null;
  let onToast = null;
  let els = {};

  async function persist() {
    await HK.Storage.saveState("notes", notes);
  }

  function render() {
    if (!els.grid) return;
    els.grid.innerHTML = "";

    notes.forEach((note, idx) => {
      const card = document.createElement("article");
      card.className = `love-note-card paper-${note.paper || "blush"}`;

      const tape = document.createElement("div");
      tape.className = "note-tape";
      card.appendChild(tape);

      const stickerChar = HK.Art.STICKERS[note.sticker] || "🎀";
      const sticker = document.createElement("span");
      sticker.className = "note-sticker";
      sticker.textContent = stickerChar;
      sticker.setAttribute("aria-hidden", "true");
      card.appendChild(sticker);

      const title = document.createElement("h3");
      title.className = "note-title";
      title.textContent = note.title || "Love Note";
      card.appendChild(title);

      const body = document.createElement("p");
      body.className = "note-body";
      body.textContent = note.body || "";
      card.appendChild(body);

      const footer = document.createElement("div");
      footer.className = "note-footer";

      const author = document.createElement("span");
      author.className = "note-author";
      author.textContent = note.author || "With Love 💕";

      const btns = document.createElement("div");
      btns.className = "card-action-group";

      const leftBtn = document.createElement("button");
      leftBtn.type = "button";
      leftBtn.className = "tiny-icon-btn";
      leftBtn.textContent = "←";
      leftBtn.disabled = idx === 0;
      leftBtn.addEventListener("click", () => moveNote(idx, -1));

      const rightBtn = document.createElement("button");
      rightBtn.type = "button";
      rightBtn.className = "tiny-icon-btn";
      rightBtn.textContent = "→";
      rightBtn.disabled = idx === notes.length - 1;
      rightBtn.addEventListener("click", () => moveNote(idx, 1));

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "tiny-icon-btn";
      editBtn.textContent = "✏️";
      editBtn.title = "Edit note";
      editBtn.addEventListener("click", () => openModal(note.id));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "tiny-icon-btn danger";
      delBtn.textContent = "🗑️";
      delBtn.title = "Delete note";
      delBtn.addEventListener("click", () => deleteNote(note.id));

      btns.append(leftBtn, rightBtn, editBtn, delBtn);
      footer.append(author, btns);
      card.appendChild(footer);

      els.grid.appendChild(card);
    });
  }

  function moveNote(idx, delta) {
    const target = idx + delta;
    if (target < 0 || target >= notes.length) return;
    const tmp = notes[idx];
    notes[idx] = notes[target];
    notes[target] = tmp;
    persist();
    render();
  }

  async function deleteNote(noteId) {
    notes = notes.filter((n) => n.id !== noteId);
    await persist();
    render();
    if (onToast) onToast("Love note removed 💌");
  }

  function openModal(noteId) {
    editingNoteId = noteId || null;
    const existing = notes.find((n) => n.id === noteId);

    els.modalTitle.textContent = existing ? "✏️ Edit Love Note" : "✨ Pin a Cute Love Note";
    els.inputTitle.value = existing ? existing.title : "";
    els.inputBody.value = existing ? existing.body : "";
    els.inputPaper.value = existing ? existing.paper || "blush" : "blush";
    els.inputSticker.value = existing ? existing.sticker || "bow" : "bow";
    els.inputAuthor.value = existing ? existing.author || "" : "With Love 💕";
    els.deleteInsideBtn.classList.toggle("hidden", !existing);

    els.modal.classList.remove("hidden");
  }

  function closeModal() {
    editingNoteId = null;
    els.modal.classList.add("hidden");
  }

  function setState(nextNotes) {
    notes = Array.isArray(nextNotes) ? nextNotes : [];
    render();
  }

  function getState() {
    return notes;
  }

  function init(initialNotes, toastFn) {
    notes = Array.isArray(initialNotes) ? initialNotes : [];
    onToast = toastFn;

    els = {
      grid: document.getElementById("notesGrid"),
      addBtn: document.getElementById("addNoteBtn"),
      modal: document.getElementById("noteModal"),
      modalTitle: document.getElementById("noteModalTitle"),
      form: document.getElementById("noteForm"),
      inputTitle: document.getElementById("inputNoteTitle"),
      inputBody: document.getElementById("inputNoteBody"),
      inputPaper: document.getElementById("inputNotePaper"),
      inputSticker: document.getElementById("inputNoteSticker"),
      inputAuthor: document.getElementById("inputNoteAuthor"),
      deleteInsideBtn: document.getElementById("deleteNoteInsideBtn"),
    };

    els.addBtn.addEventListener("click", () => openModal(null));

    els.form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const payload = {
        id: editingNoteId || HK.Storage.generateId("note"),
        title: els.inputTitle.value.trim() || "Sweet Note",
        body: els.inputBody.value.trim(),
        paper: els.inputPaper.value,
        sticker: els.inputSticker.value,
        author: els.inputAuthor.value.trim() || "With Love 💕",
      };

      if (editingNoteId) {
        const idx = notes.findIndex((n) => n.id === editingNoteId);
        if (idx >= 0) notes[idx] = payload;
      } else {
        notes.unshift(payload);
      }

      await persist();
      closeModal();
      render();
      HK.Effects.burstConfetti(root.innerWidth / 2, root.innerHeight / 2, 22);
      if (onToast) onToast("Love note pinned to your board! 💌✨");
    });

    els.deleteInsideBtn.addEventListener("click", async () => {
      const id = editingNoteId;
      closeModal();
      if (id) await deleteNote(id);
    });

    render();
  }

  HK.Notes = {
    init,
    setState,
    getState,
  };
})(window);
