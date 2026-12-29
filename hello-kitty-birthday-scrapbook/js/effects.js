/* ==========================================================================
   Sparkle Cursor Trail, Floating Ambient Hearts & Celebration Confetti
   ========================================================================== */
(function (root) {
  "use strict";

  const HK = (root.HKScrapbook = root.HKScrapbook || {});

  let canvas = null;
  let ctx = null;
  let ambientLayer = null;
  let particles = [];
  let rafId = 0;
  let lastTrailTime = 0;

  let cursorEnabled = true;
  let ambientEnabled = true;

  const COLORS = ["#FF5C8A", "#FF85A9", "#FFB6D5", "#FFD166", "#FFFFFF", "#FF3B73"];
  const AMBIENT_ICONS = ["💗", "🎀", "✨", "🌸", "💕", "🍓", "⭐"];

  function prefersReducedMotion() {
    return root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function resizeCanvas() {
    if (!canvas) return;
    const dpr = Math.min(root.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(root.innerWidth * dpr);
    canvas.height = Math.floor(root.innerHeight * dpr);
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function drawStar(c, x, y, r) {
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2;
      const ox = x + Math.cos(angle) * r;
      const oy = y + Math.sin(angle) * r;
      const ix = x + Math.cos(angle + Math.PI / 4) * (r * 0.36);
      const iy = y + Math.sin(angle + Math.PI / 4) * (r * 0.36);
      if (i === 0) c.moveTo(ox, oy);
      else c.lineTo(ox, oy);
      c.lineTo(ix, iy);
    }
    c.closePath();
    c.fill();
  }

  function drawHeart(c, x, y, size) {
    c.beginPath();
    c.moveTo(x, y + size * 0.3);
    c.bezierCurveTo(x, y - size * 0.4, x - size, y - size * 0.4, x - size, y + size * 0.15);
    c.bezierCurveTo(x - size, y + size * 0.65, x, y + size, x, y + size * 1.15);
    c.bezierCurveTo(x, y + size, x + size, y + size * 0.65, x + size, y + size * 0.15);
    c.bezierCurveTo(x + size, y - size * 0.4, x, y - size * 0.4, x, y + size * 0.3);
    c.fill();
  }

  function ensureLoop() {
    if (rafId || !ctx) return;
    const tick = () => {
      ctx.clearRect(0, 0, root.innerWidth, root.innerHeight);
      const next = [];
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.rotation += p.rotSpeed;
        p.life -= p.decay;

        if (p.life > 0) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
          ctx.fillStyle = p.color;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);

          if (p.shape === "heart") {
            drawHeart(ctx, 0, -p.size * 0.5, p.size * 0.55);
          } else if (p.shape === "star") {
            drawStar(ctx, 0, 0, p.size);
          } else {
            ctx.fillRect(-p.size * 0.6, -p.size * 0.32, p.size * 1.2, p.size * 0.64);
          }
          ctx.restore();
          next.push(p);
        }
      }
      particles = next;
      if (particles.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };
    rafId = requestAnimationFrame(tick);
  }

  function spawnTrailParticle(x, y) {
    if (particles.length > 180) return;
    const shapes = ["star", "heart"];
    particles.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 1.2,
      vy: -0.6 - Math.random() * 1.2,
      gravity: 0.02,
      size: 5 + Math.random() * 5,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      shape: shapes[Math.floor(Math.random() * shapes.length)],
      rotation: Math.random() * Math.PI,
      rotSpeed: (Math.random() - 0.5) * 0.08,
      life: 1,
      decay: 0.032,
    });
    ensureLoop();
  }

  function burstConfetti(x, y, count) {
    if (prefersReducedMotion()) return;
    const cx = typeof x === "number" ? x : root.innerWidth / 2;
    const cy = typeof y === "number" ? y : root.innerHeight / 3;
    const total = count || 42;
    const shapes = ["heart", "star", "ribbon"];

    for (let i = 0; i < total; i++) {
      const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.5;
      const speed = 2.5 + Math.random() * 6.5;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.5,
        gravity: 0.14,
        size: 6 + Math.random() * 6,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        shape: shapes[i % shapes.length],
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.2,
        life: 1,
        decay: 0.012 + Math.random() * 0.01,
      });
    }
    ensureLoop();
  }

  function renderAmbientParticles() {
    if (!ambientLayer) return;
    ambientLayer.innerHTML = "";
    if (!ambientEnabled || prefersReducedMotion()) return;

    const count = 18;
    for (let i = 0; i < count; i++) {
      const el = document.createElement("span");
      el.className = "ambient-particle";
      el.textContent = AMBIENT_ICONS[i % AMBIENT_ICONS.length];
      el.style.left = `${(i * 5.7 + Math.random() * 4) % 98}%`;
      el.style.fontSize = `${14 + (i % 4) * 5}px`;
      el.style.animationDuration = `${11 + (i % 6) * 2.6}s`;
      el.style.animationDelay = `-${(i * 1.9) % 14}s`;
      ambientLayer.appendChild(el);
    }
  }

  function setOptions(opts) {
    if (typeof opts.cursorSparkles === "boolean") {
      cursorEnabled = opts.cursorSparkles;
    }
    if (typeof opts.floatingAmbient === "boolean" && opts.floatingAmbient !== ambientEnabled) {
      ambientEnabled = opts.floatingAmbient;
      renderAmbientParticles();
    }
  }

  function init(opts) {
    canvas = document.getElementById("effectsCanvas");
    ctx = canvas ? canvas.getContext("2d") : null;
    ambientLayer = document.getElementById("ambientLayer");

    if (opts) {
      cursorEnabled = opts.cursorSparkles !== false;
      ambientEnabled = opts.floatingAmbient !== false;
    }

    resizeCanvas();
    renderAmbientParticles();

    root.addEventListener("resize", resizeCanvas);

    root.addEventListener(
      "pointermove",
      (ev) => {
        if (!cursorEnabled || prefersReducedMotion()) return;
        const now = performance.now();
        if (now - lastTrailTime > 36) {
          lastTrailTime = now;
          spawnTrailParticle(ev.clientX, ev.clientY);
        }
      },
      { passive: true }
    );

    root.addEventListener(
      "pointerdown",
      (ev) => {
        if (!cursorEnabled || prefersReducedMotion()) return;
        burstConfetti(ev.clientX, ev.clientY, 10);
      },
      { passive: true }
    );
  }

  HK.Effects = {
    init: init,
    setOptions: setOptions,
    burstConfetti: burstConfetti,
  };
})(window);
