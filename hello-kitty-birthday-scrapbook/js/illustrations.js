/* ==========================================================================
   Original Kawaii SVG Art Generators & Interactive Birthday Video Reel
   ========================================================================== */
(function (root) {
  "use strict";

  const HK = (root.HKScrapbook = root.HKScrapbook || {});

  const STICKERS = {
    bow: "🎀",
    heart: "💗",
    cherry: "🍒",
    kitty: "🐱",
    sparkle: "✨",
    flower: "🌸",
    strawberry: "🍓",
    crown: "👑",
    none: "",
  };

  function svgToDataUri(svgContent) {
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgContent.trim());
  }

  function buildArtCardDataUri(variant) {
    const palettes = {
      picnic: {
        bg1: "#FFE6F0",
        bg2: "#FFD6E8",
        accent: "#FF5C8A",
        label: "Strawberry Picnic",
        sub: "Sweetest afternoons together",
      },
      starlight: {
        bg1: "#FFEAF4",
        bg2: "#F6D9FF",
        accent: "#D9386A",
        label: "Starlight Wishes",
        sub: "Dreaming under pastel skies",
      },
      sakura: {
        bg1: "#FFF5F8",
        bg2: "#FFC8E0",
        accent: "#FF4778",
        label: "Cherry Blossom Walk",
        sub: "Pink petals & warm smiles",
      },
      teaparty: {
        bg1: "#FFFDF6",
        bg2: "#FFE0EC",
        accent: "#E83E6B",
        label: "Kawaii Tea Party",
        sub: "Cupcakes, bows & giggles",
      },
    };
    const p = palettes[variant] || palettes.picnic;

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${p.bg1}"/>
            <stop offset="100%" stop-color="${p.bg2}"/>
          </linearGradient>
        </defs>
        <rect width="640" height="480" rx="28" fill="url(#g)"/>
        <!-- Subtle Polka Dots -->
        <g fill="#FFFFFF" opacity="0.5">
          <circle cx="70" cy="70" r="10"/><circle cx="170" cy="50" r="7"/>
          <circle cx="520" cy="80" r="11"/><circle cx="570" cy="190" r="8"/>
          <circle cx="90" cy="390" r="9"/><circle cx="540" cy="400" r="12"/>
        </g>
        <!-- Soft Cloud -->
        <path d="M120 330 H520 C560 330 578 296 558 270 C544 252 518 248 498 258 C482 216 436 196 394 214 C362 182 296 184 268 224 C230 212 184 228 172 264 C132 264 102 302 120 330 Z" fill="#FFFFFF" opacity="0.88"/>
        <!-- Cute Kitty Silhouette -->
        <g transform="translate(320, 215)">
          <path d="M-64 -26 L-76 -84 L-32 -52 Z" fill="#FFFFFF" stroke="#5A2D42" stroke-width="5" stroke-linejoin="round"/>
          <path d="M-58 -36 L-66 -70 L-38 -48 Z" fill="#FFB6D5"/>
          <path d="M64 -26 L76 -84 L32 -52 Z" fill="#FFFFFF" stroke="#5A2D42" stroke-width="5" stroke-linejoin="round"/>
          <path d="M58 -36 L66 -70 L38 -48 Z" fill="#FFB6D5"/>
          <ellipse cx="0" cy="0" rx="80" ry="62" fill="#FFFFFF" stroke="#5A2D42" stroke-width="5"/>
          <ellipse cx="-44" cy="12" rx="12" ry="7" fill="#FFB6D5"/>
          <ellipse cx="44" cy="12" rx="12" ry="7" fill="#FFB6D5"/>
          <circle cx="-30" cy="-4" r="7" fill="#4A2236"/>
          <circle cx="30" cy="-4" r="7" fill="#4A2236"/>
          <ellipse cx="0" cy="8" rx="8" ry="5.5" fill="#FFD166" stroke="#E0A100" stroke-width="2"/>
          <line x1="-90" y1="-12" x2="-66" y2="-6" stroke="#5A2D42" stroke-width="4" stroke-linecap="round"/>
          <line x1="-94" y1="4" x2="-68" y2="4" stroke="#5A2D42" stroke-width="4" stroke-linecap="round"/>
          <line x1="90" y1="-12" x2="66" y2="-6" stroke="#5A2D42" stroke-width="4" stroke-linecap="round"/>
          <line x1="94" y1="4" x2="68" y2="4" stroke="#5A2D42" stroke-width="4" stroke-linecap="round"/>
          <!-- Pink Bow -->
          <g transform="translate(46, -56) rotate(18)">
            <path d="M0 0 C-16 -22, -38 -16, -34 2 C-38 22, -16 24, 0 0 Z" fill="${p.accent}" stroke="#5A2D42" stroke-width="4"/>
            <path d="M0 0 C16 -22, 38 -16, 34 2 C38 22, 16 24, 0 0 Z" fill="${p.accent}" stroke="#5A2D42" stroke-width="4"/>
            <circle cx="0" cy="0" r="10" fill="#FF85A9" stroke="#5A2D42" stroke-width="4"/>
          </g>
        </g>
        <!-- Decorative Hearts & Stars -->
        <path d="M135 128 C135 114, 155 114, 155 129 C155 144, 135 158, 135 158 C135 158, 115 144, 115 129 C115 114, 135 114, 135 128 Z" fill="#FF5C8A"/>
        <path d="M505 130 C505 118, 522 118, 522 131 C522 144, 505 155, 505 155 C505 155, 488 144, 488 131 C488 118, 505 118, 505 130 Z" fill="#FF85A9"/>
        <text x="320" y="388" text-anchor="middle" font-family="Quicksand, sans-serif" font-size="30" font-weight="700" fill="#5A2D42">${p.label}</text>
        <text x="320" y="424" text-anchor="middle" font-family="Quicksand, sans-serif" font-size="19" font-weight="600" fill="${p.accent}">${p.sub}</text>
      </svg>`;
    return svgToDataUri(svg);
  }

  function buildVideoThumbDataUri(title, subtitle) {
    const safeTitle = String(title || "Special Video").replace(/[<>&"]/g, "");
    const safeSub = String(subtitle || "Pink Cinema Memory").replace(/[<>&"]/g, "");
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
        <defs>
          <linearGradient id="vg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFE6F0"/>
            <stop offset="50%" stop-color="#FFD0E5"/>
            <stop offset="100%" stop-color="#FFB6D5"/>
          </linearGradient>
        </defs>
        <rect width="640" height="360" fill="url(#vg)"/>
        <rect x="18" y="18" width="604" height="324" rx="22" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-dasharray="12 10"/>
        <circle cx="110" cy="88" r="24" fill="#FFFFFF" opacity="0.5"/>
        <circle cx="535" cy="272" r="34" fill="#FFFFFF" opacity="0.45"/>
        <path d="M510 78 C510 66, 526 66, 526 79 C526 92, 510 103, 510 103 C510 103, 494 92, 494 79 C494 66, 510 66, 510 78 Z" fill="#FF4778"/>
        <g transform="translate(320, 128)">
          <path d="M0 0 C-22 -28, -50 -20, -44 4 C-50 28, -22 32, 0 0 Z" fill="#FF4778" stroke="#FFFFFF" stroke-width="4"/>
          <path d="M0 0 C22 -28, 50 -20, 44 4 C50 28, 22 32, 0 0 Z" fill="#FF4778" stroke="#FFFFFF" stroke-width="4"/>
          <circle cx="0" cy="0" r="13" fill="#FF85A9" stroke="#FFFFFF" stroke-width="4"/>
        </g>
        <text x="320" y="216" text-anchor="middle" font-family="Quicksand, sans-serif" font-size="30" font-weight="700" fill="#5A2D42">${safeTitle}</text>
        <text x="320" y="256" text-anchor="middle" font-family="Quicksand, sans-serif" font-size="20" font-weight="600" fill="#D92B5A">${safeSub}</text>
      </svg>`;
    return svgToDataUri(svg);
  }

  /**
   * Animated canvas reel for the built-in sample video card so clicking Play
   * immediately plays a dreamy animated Hello Kitty birthday greeting reel.
   */
  function startCanvasBirthdayReel(container, recipientName) {
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 450;
    container.innerHTML = "";
    container.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    let animId = 0;
    let startTime = performance.now();

    const hearts = Array.from({ length: 18 }, (_, idx) => ({
      x: (idx * 47 + 30) % 760,
      y: (idx * 63) % 450,
      size: 10 + (idx % 4) * 5,
      speed: 0.7 + (idx % 5) * 0.28,
      hue: idx % 2 === 0 ? "#FF5C8A" : "#FF85A9",
    }));

    function drawHeart(cx, cy, r, color) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(cx, cy + r * 0.35);
      ctx.bezierCurveTo(cx, cy - r * 0.4, cx - r, cy - r * 0.4, cx - r, cy + r * 0.15);
      ctx.bezierCurveTo(cx - r, cy + r * 0.7, cx, cy + r * 1.05, cx, cy + r * 1.25);
      ctx.bezierCurveTo(cx, cy + r * 1.05, cx + r, cy + r * 0.7, cx + r, cy + r * 0.15);
      ctx.bezierCurveTo(cx + r, cy - r * 0.4, cx, cy - r * 0.4, cx, cy + r * 0.35);
      ctx.fill();
      ctx.restore();
    }

    function frame(now) {
      const t = (now - startTime) / 1000;
      const grad = ctx.createLinearGradient(0, 0, 800, 450);
      grad.addColorStop(0, "#FFE6F0");
      grad.addColorStop(0.55, "#FFD0E5");
      grad.addColorStop(1, "#FFF5F9");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 800, 450);

      // Floating hearts
      hearts.forEach((h) => {
        h.y -= h.speed;
        if (h.y < -30) h.y = 470;
        const sway = Math.sin(t * 2 + h.x) * 8;
        drawHeart(h.x + sway, h.y, h.size, h.hue);
      });

      // Soft white stage card
      ctx.fillStyle = "rgba(255, 255, 255, 0.86)";
      ctx.strokeStyle = "#FF85A9";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(90, 52, 620, 346, 32);
      ctx.fill();
      ctx.stroke();

      // Bouncing Kitty head
      const bounce = Math.sin(t * 3.2) * 8;
      ctx.save();
      ctx.translate(400, 175 + bounce);
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#5A2D42";
      ctx.lineWidth = 4;

      // Ears
      ctx.beginPath();
      ctx.moveTo(-48, -22);
      ctx.lineTo(-62, -68);
      ctx.lineTo(-22, -42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(48, -22);
      ctx.lineTo(62, -68);
      ctx.lineTo(22, -42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.beginPath();
      ctx.ellipse(0, 0, 62, 47, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Eyes & Nose
      ctx.fillStyle = "#4A2236";
      ctx.beginPath();
      ctx.ellipse(-24, -4, 5, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(24, -4, 5, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#FFD166";
      ctx.beginPath();
      ctx.ellipse(0, 7, 6, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bow
      ctx.save();
      ctx.translate(38, -42);
      ctx.rotate(0.28);
      ctx.fillStyle = "#FF4778";
      ctx.beginPath();
      ctx.ellipse(-15, 0, 14, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(15, 0, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#FF85A9";
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.restore();

      // Text
      ctx.textAlign = "center";
      ctx.fillStyle = "#D92B5A";
      ctx.font = "700 32px Quicksand, sans-serif";
      ctx.fillText("Happy Birthday, " + (recipientName || "Sweetheart") + "! 🎀", 400, 292);

      ctx.fillStyle = "#5A2D42";
      ctx.font = "600 20px Quicksand, sans-serif";
      ctx.fillText("Upload your own special videos or add YouTube links anytime!", 400, 336);

      ctx.fillStyle = "#FF5C8A";
      ctx.font = "700 15px Quicksand, sans-serif";
      ctx.fillText("✨ Built-in Pink Cinema Preview Reel ✨", 400, 370);

      animId = requestAnimationFrame(frame);
    }

    animId = requestAnimationFrame(frame);
    return function stop() {
      cancelAnimationFrame(animId);
    };
  }

  HK.Art = {
    STICKERS,
    buildArtCardDataUri,
    buildVideoThumbDataUri,
    startCanvasBirthdayReel,
  };
})(window);
