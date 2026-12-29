/* ==========================================================================
   Kawaii Polaroid Photo Booth (Webcam Selfie or Photo Upload + Pink Frames)
   ========================================================================== */
(function (root) {
  "use strict";

  const HK = (root.HKScrapbook = root.HKScrapbook || {});

  let stream = null;
  let capturedSource = null; // HTMLImageElement or HTMLCanvasElement snapshot
  let els = {};

  function drawEmptyPlaceholder() {
    if (!els.canvas) return;
    const ctx = els.canvas.getContext("2d");
    const w = els.canvas.width;
    const h = els.canvas.height;
    ctx.fillStyle = "#fdf3f4";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "#f9bec7";
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, w - 48, h - 140);

    ctx.fillStyle = "#930027";
    ctx.textAlign = "center";
    ctx.font = "700 26px Quicksand, sans-serif";
    ctx.fillText("📷 Polaroid Photo Booth", w / 2, h / 2 - 20);
    ctx.fillStyle = "#7a293d";
    ctx.font = "600 18px Quicksand, sans-serif";
    ctx.fillText("Start Camera or Pick a Photo below", w / 2, h / 2 + 18);
  }

  function renderPolaroid() {
    if (!els.canvas || !capturedSource) {
      drawEmptyPlaceholder();
      return;
    }
    const ctx = els.canvas.getContext("2d");
    const w = els.canvas.width;
    const h = els.canvas.height;
    const style = els.frameSelect.value || "bow";

    const palettes = {
      bow: { bg: "#fff9fa", border: "#f9bec7", text: "#930027", badge: "🎀" },
      strawberry: { bg: "#fae0e4", border: "#ff85a1", text: "#490014", badge: "🍓" },
      minimal: { bg: "#fdf3f4", border: "#f7cad0", text: "#930027", badge: "🌸" },
      classic: { bg: "#ffffff", border: "#fae0e4", text: "#490014", badge: "" },
    };
    const p = palettes[style] || palettes.bow;

    // Polaroid card background
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    // Inner photo box
    const padX = 36;
    const padTop = 36;
    const boxW = w - padX * 2;
    const boxH = h - 170;

    ctx.save();
    ctx.beginPath();
    ctx.rect(padX, padTop, boxW, boxH);
    ctx.clip();

    const sw = capturedSource.width || capturedSource.videoWidth || boxW;
    const sh = capturedSource.height || capturedSource.videoHeight || boxH;
    const scale = Math.max(boxW / sw, boxH / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    const dx = padX + (boxW - dw) / 2;
    const dy = padTop + (boxH - dh) / 2;
    ctx.drawImage(capturedSource, dx, dy, dw, dh);
    ctx.restore();

    ctx.strokeStyle = p.border;
    ctx.lineWidth = 3;
    ctx.strokeRect(padX, padTop, boxW, boxH);

    // Caption & sticker
    const caption = (els.captionInput.value || "Birthday Polaroid 🎀").trim();
    ctx.fillStyle = p.text;
    ctx.textAlign = "center";
    ctx.font = "700 32px Caveat, Quicksand, cursive";
    ctx.fillText(caption, w / 2, h - 68);

    if (p.badge) {
      ctx.font = "36px sans-serif";
      ctx.fillText(p.badge, w - 58, 66);
    }

    els.saveBtn.disabled = false;
    els.downloadBtn.disabled = false;
  }

  function stopCamera() {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
    if (els.video) {
      els.video.srcObject = null;
      els.video.classList.add("hidden");
    }
    if (els.canvas) els.canvas.classList.remove("hidden");
    if (els.snapBtn) els.snapBtn.classList.add("hidden");
    if (els.startCamBtn) els.startCamBtn.textContent = "📷 Start Camera";
  }

  async function startCamera() {
    if (stream) {
      stopCamera();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      root.alert("Camera is not supported in this browser. You can use 'Pick Photo' instead!");
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      els.video.srcObject = stream;
      els.video.classList.remove("hidden");
      els.canvas.classList.add("hidden");
      els.snapBtn.classList.remove("hidden");
      els.startCamBtn.textContent = "⏹ Stop Camera";
    } catch (_err) {
      root.alert("Could not access camera. Please allow camera permission or use 'Pick Photo'.");
    }
  }

  function snapFromCamera() {
    if (!stream || !els.video.videoWidth) return;
    const snap = document.createElement("canvas");
    snap.width = els.video.videoWidth;
    snap.height = els.video.videoHeight;
    snap.getContext("2d").drawImage(els.video, 0, 0);
    capturedSource = snap;
    stopCamera();
    renderPolaroid();
  }

  function loadFromFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    stopCamera();
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      capturedSource = img;
      renderPolaroid();
    };
    img.src = url;
  }

  function init() {
    els = {
      video: document.getElementById("boothVideo"),
      canvas: document.getElementById("boothCanvas"),
      startCamBtn: document.getElementById("boothStartCamBtn"),
      snapBtn: document.getElementById("boothSnapBtn"),
      fileInput: document.getElementById("boothFileInput"),
      pickFileBtn: document.getElementById("boothPickFileBtn"),
      frameSelect: document.getElementById("boothFrameSelect"),
      captionInput: document.getElementById("boothCaptionInput"),
      saveBtn: document.getElementById("boothSaveGalleryBtn"),
      downloadBtn: document.getElementById("boothDownloadBtn"),
    };

    if (!els.canvas) return;
    drawEmptyPlaceholder();

    els.startCamBtn.addEventListener("click", startCamera);
    els.snapBtn.addEventListener("click", snapFromCamera);
    els.pickFileBtn.addEventListener("click", () => els.fileInput.click());
    els.fileInput.addEventListener("change", (ev) => {
      if (ev.target.files && ev.target.files[0]) loadFromFile(ev.target.files[0]);
      ev.target.value = "";
    });

    els.frameSelect.addEventListener("change", renderPolaroid);
    els.captionInput.addEventListener("input", renderPolaroid);

    els.downloadBtn.addEventListener("click", () => {
      if (!capturedSource) return;
      const a = document.createElement("a");
      a.download = `polaroid-${Date.now()}.png`;
      a.href = els.canvas.toDataURL("image/png");
      a.click();
    });

    els.saveBtn.addEventListener("click", () => {
      if (!capturedSource) return;
      els.canvas.toBlob(async (blob) => {
        if (!blob || !HK.Gallery || !HK.Gallery.addPhotoFromBlob) return;
        const cap = (els.captionInput.value || "Polaroid Selfie 🎀").trim();
        await HK.Gallery.addPhotoFromBlob(blob, cap);
        document.getElementById("memories").scrollIntoView({ behavior: "smooth" });
      }, "image/png");
    });
  }

  HK.PhotoBooth = { init };
})(window);
