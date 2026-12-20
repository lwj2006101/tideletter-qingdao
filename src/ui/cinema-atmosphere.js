/**
 * 潮汐来信 · TideLetter (中国石油大学（华东）· 唐岛湾精雕版)
 * 电影级光晕、镜头炫光与全局微粒氛围层 (src/ui/cinema-atmosphere.js)
 *
 * 为全部 8 个 3D 章节注入统一的“新海诚电影感”后期光学层次：
 *  - 分章自适应光学配色（月夜银蓝 / 橘子海琥珀 / 深夜星辉 / 雨夜微光 / 黄海黎明金粉）
 *  - 轻盈柔美的横幅变形镜头光晕（Anamorphic Sun Streak）与六边形柔焦光斑
 *  - 随海风缓缓漂浮的景深光尘微粒，全程 GPU 轻量合成、零性能负担
 */
(function (global) {
  'use strict';

  function makeRng(seed) {
    let n = seed | 0;
    const f = function () {
      n = (n + 1831565813) | 0;
      let t = Math.imul(n ^ (n >>> 15), 1 | n);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.range = function (a, b) { return a + (b - a) * f(); };
    return f;
  }

  const MOODS = {
    prologue:           { sx: 0.34, sy: 0.24, col: [176, 212, 255], streak: 0.16, flare: 0.14, moteCol: [215, 232, 255], moteAlpha: 0.42 },
    gate:               { sx: 0.44, sy: 0.34, col: [255, 198, 134], streak: 0.44, flare: 0.38, moteCol: [255, 224, 168], moteAlpha: 0.58 },
    'interlude-autumn': { sx: 0.42, sy: 0.34, col: [255, 206, 146], streak: 0.26, flare: 0.20, moteCol: [255, 226, 174], moteAlpha: 0.46 },
    playground:         { sx: 0.24, sy: 0.22, col: [194, 214, 255], streak: 0.18, flare: 0.18, moteCol: [220, 234, 255], moteAlpha: 0.44 },
    'interlude-winter': { sx: 0.56, sy: 0.26, col: [232, 242, 255], streak: 0.20, flare: 0.16, moteCol: [244, 250, 255], moteAlpha: 0.45 },
    library:            { sx: 0.46, sy: 0.24, col: [255, 218, 170], streak: 0.12, flare: 0.12, moteCol: [204, 226, 246], moteAlpha: 0.34 },
    'interlude-summer': { sx: 0.26, sy: 0.22, col: [255, 240, 196], streak: 0.32, flare: 0.26, moteCol: [255, 246, 210], moteAlpha: 0.52 },
    rooftop:            { sx: 0.78, sy: 0.36, col: [255, 214, 158], streak: 0.68, flare: 0.62, moteCol: [255, 240, 202], moteAlpha: 0.64 }
  };

  global.mountCinemaAtmosphere = function () {
    const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rng = makeRng(202612);

    const canvas = document.createElement('canvas');
    canvas.id = 'cinemaFx';
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, {
      position: 'fixed',
      inset: '0',
      width: '100%',
      height: '100%',
      zIndex: '3',
      pointerEvents: 'none',
      mixBlendMode: 'screen'
    });
    const barT = document.getElementById('barT');
    if (barT && barT.parentNode) barT.parentNode.insertBefore(canvas, barT);
    else document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, last = 0, elapsed = 0;

    // Soft glowing sprite for zero-cost mote rendering
    const glowSprite = (function () {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d');
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.28, 'rgba(255,248,232,.55)');
      gr.addColorStop(0.65, 'rgba(255,232,200,.14)');
      gr.addColorStop(1, 'rgba(255,220,180,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
      return c;
    })();

    const motes = Array.from({ length: 28 }, function () {
      return {
        x: rng(),
        y: rng.range(0.08, 0.88),
        r: rng.range(1.4, 4.2),
        a: rng.range(0.18, 0.62),
        vx: rng.range(0.004, 0.014),
        vy: rng.range(-0.007, 0.003),
        ph: rng() * 6.28,
        tw: rng.range(0.9, 2.2)
      };
    });

    const cur = {
      sx: 0.82, sy: 0.34,
      r: 255, g: 212, b: 162,
      streak: 0.2, flare: 0.16,
      moteAlpha: 0.45
    };
    let target = MOODS.prologue;
    let boost = 1.0;

    function resize() {
      const dpr = Math.min(1.25, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawHexFlare(cx, cy, rad, colStr, alpha) {
      if (alpha < 0.01) return;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.25;
        const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = colStr;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255,248,236,0.35)';
      ctx.stroke();
      ctx.restore();
    }

    function tick(now) {
      requestAnimationFrame(tick);
      if (document.hidden) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      elapsed += dt;

      const k = 1 - Math.exp(-dt * 2.2);
      cur.sx += (target.sx - cur.sx) * k;
      cur.sy += (target.sy - cur.sy) * k;
      cur.r += (target.col[0] - cur.r) * k;
      cur.g += (target.col[1] - cur.g) * k;
      cur.b += (target.col[2] - cur.b) * k;
      cur.streak += (target.streak * boost - cur.streak) * k;
      cur.flare += (target.flare * boost - cur.flare) * k;
      cur.moteAlpha += (target.moteAlpha - cur.moteAlpha) * k;

      ctx.clearRect(0, 0, w, h);

      const sx = cur.sx * w;
      const sy = cur.sy * h;
      const rgb = Math.round(cur.r) + ',' + Math.round(cur.g) + ',' + Math.round(cur.b);
      const breathe = 0.88 + 0.12 * Math.sin(elapsed * 0.75);

      // 1. Wide warm-atmospheric sun/moon light wrap
      const wrapR = Math.max(w, h) * 0.42;
      const gWrap = ctx.createRadialGradient(sx, sy, 0, sx, sy, wrapR);
      gWrap.addColorStop(0, 'rgba(' + rgb + ',' + (cur.streak * 0.34 * breathe).toFixed(3) + ')');
      gWrap.addColorStop(0.35, 'rgba(' + rgb + ',' + (cur.streak * 0.14 * breathe).toFixed(3) + ')');
      gWrap.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = gWrap;
      ctx.fillRect(0, 0, w, h);

      // 2. Makoto Shinkai horizontal anamorphic lens streak + radiant star burst core
      if (cur.streak > 0.06) {
        const sw = w * 0.52;
        const sh = Math.max(8, h * 0.018);
        const gStr = ctx.createLinearGradient(sx - sw, sy, sx + sw, sy);
        gStr.addColorStop(0, 'rgba(' + rgb + ',0)');
        gStr.addColorStop(0.28, 'rgba(' + rgb + ',' + (cur.streak * 0.16 * breathe).toFixed(3) + ')');
        gStr.addColorStop(0.5, 'rgba(255,252,240,' + (cur.streak * 0.46 * breathe).toFixed(3) + ')');
        gStr.addColorStop(0.72, 'rgba(' + rgb + ',' + (cur.streak * 0.16 * breathe).toFixed(3) + ')');
        gStr.addColorStop(1, 'rgba(' + rgb + ',0)');
        ctx.save();
        ctx.translate(sx, sy);
        ctx.scale(1, 0.28);
        ctx.fillStyle = gStr;
        ctx.beginPath();
        ctx.ellipse(0, 0, sw, sh * 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Thin bright horizontal optical core line
        const gThin = ctx.createLinearGradient(sx - sw * 0.72, sy, sx + sw * 0.72, sy);
        gThin.addColorStop(0, 'rgba(255,250,236,0)');
        gThin.addColorStop(0.5, 'rgba(255,252,242,' + (cur.streak * 0.55 * breathe).toFixed(3) + ')');
        gThin.addColorStop(1, 'rgba(255,250,236,0)');
        ctx.fillStyle = gThin;
        ctx.fillRect(sx - sw * 0.72, sy - 1.5, sw * 1.44, 3);
      }

      // 3. Delicate diagonal optical lens-flare hexagons + subtle prism halo ring along screen axis
      if (cur.flare > 0.08) {
        const cx = w * 0.5, cy = h * 0.5;
        const dx = cx - sx, dy = cy - sy;
        const baseA = cur.flare * 0.34 * breathe;
        drawHexFlare(sx + dx * 0.48, sy + dy * 0.48, Math.min(w, h) * 0.036, 'rgba(' + rgb + ',0.68)', baseA);
        drawHexFlare(sx + dx * 0.88, sy + dy * 0.88, Math.min(w, h) * 0.022, 'rgba(176,232,255,0.68)', baseA * 0.92);
        drawHexFlare(sx + dx * 1.32, sy + dy * 1.32, Math.min(w, h) * 0.056, 'rgba(255,212,168,0.52)', baseA * 0.78);
        drawHexFlare(sx + dx * 1.66, sy + dy * 1.66, Math.min(w, h) * 0.018, 'rgba(255,248,216,0.75)', baseA * 0.9);
        // Delicate iridescent circular aperture ring
        ctx.save();
        ctx.globalAlpha = baseA * 0.55;
        ctx.strokeStyle = 'rgba(255,234,196,0.8)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(sx + dx * 1.08, sy + dy * 1.08, Math.min(w, h) * 0.072, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Floating sunlit sea-breeze bokeh motes
      if (!reduced) {
        for (let i = 0; i < motes.length; i++) {
          const m = motes[i];
          m.x += (m.vx + Math.sin(elapsed * 0.45 + m.ph) * 0.002) * dt;
          m.y += (m.vy + Math.cos(elapsed * 0.38 + m.ph) * 0.002) * dt;
          if (m.x > 1.04) m.x = -0.04;
          if (m.y < 0.04) m.y = 0.90;
          if (m.y > 0.92) m.y = 0.06;
          const rad = m.r * (1 + 0.18 * Math.sin(elapsed * m.tw + m.ph)) * 3.0;
          const a = m.a * cur.moteAlpha * (0.52 + 0.48 * Math.sin(elapsed * m.tw + m.ph));
          ctx.globalAlpha = a;
          ctx.drawImage(glowSprite, m.x * w - rad, m.y * h - rad, rad * 2, rad * 2);
        }
        ctx.globalAlpha = 1;
      }
    }

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('director:beat', function (e) {
      const d = e.detail || {};
      if (d.chapter && MOODS[d.chapter.id]) {
        target = MOODS[d.chapter.id];
        // Extra golden glow on library cloud-break beats 5..6
        if (d.chapter.id === 'library' && d.beat && d.beat.localIndex >= 5) {
          boost = 2.6;
        } else {
          boost = 1.0;
        }
      }
    });
    window.addEventListener('mixer:fader', function (e) {
      const d = e.detail || {};
      boost = (1 + (+d.warm || 0) * 0.55) * (1 - (+d.rain || 0) * 0.65);
    });

    last = performance.now();
    requestAnimationFrame(tick);
  };
})(window);
