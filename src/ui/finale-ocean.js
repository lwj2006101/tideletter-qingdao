/**
 * 潮汐来信 · TideLetter
 * 终章观海天台实时大气叠层 (src/ui/finale-ocean.js)
 *
 * 保持 Three.js 实时 3D 观海天台、动态黄海波光、灯塔、栈桥与海鸥持续 60FPS 运行，
 * 并将混音台三路氛围推子（海雾·雨幕 / 暖音·黑胶 / 潮汐·海鸥）实时映射到 2D 大气雨丝、暖光与纸飞机滑翔层。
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

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  const DOCK_CSS = [
    '#dockLayer{position:fixed;inset:0;z-index:2;pointer-events:none;overflow:hidden;',
    'opacity:0;visibility:hidden;transition:opacity 650ms ease,visibility 0s 650ms}',
    '#dockLayer.on{opacity:1;visibility:visible;transition:opacity 650ms ease}',
    '#dockLayer>*{position:absolute;inset:0;width:100%;height:100%;display:block}',
    '#dockMist{opacity:0;background:linear-gradient(180deg,rgba(164,196,226,.78) 0%,rgba(166,192,224,.48) 56%,rgba(140,174,212,.22) 100%)}',
    '#dockAmber{opacity:0;mix-blend-mode:soft-light;background:linear-gradient(180deg,rgb(255,190,118),rgb(255,152,94))}',
    '#dockSun{opacity:0;mix-blend-mode:screen;',
    'background:radial-gradient(circle 42vmax at var(--sx,81%) var(--sy,34%),rgba(255,226,168,.85) 0,rgba(255,198,132,.42) 16%,rgba(255,170,110,.12) 48%,rgba(255,160,100,0) 100%)}',
    '#dockGuard{background:linear-gradient(180deg,rgba(18,28,54,.18) 0%,rgba(18,28,54,.06) 24%,rgba(18,28,54,0) 44%)}'
  ].join('');

  global.createFinaleOceanOverlay = function () {
    const rng = makeRng(200);
    let layerEl, canvasEl, ctx, mistEl, amberEl, sunEl;
    let active = false;
    let flashTimer = 0;

    const target = { rain: 0, warm: 0, wind: 0 };
    const cur = { rain: 0, warm: 0, wind: 0 };
    const state = { raf: 0, last: 0, w: 0, h: 0, s: 1, sun: { x: 0, y: 0 } };

    const dust = Array.from({ length: 16 }, function () {
      return {
        x: rng(), y: rng.range(0.1, 0.82), r: rng.range(1.0, 2.4),
        a: rng.range(0.24, 0.52), ph: rng() * 6.28,
        vx: rng.range(0.004, 0.012), vy: -rng.range(0.002, 0.008)
      };
    });
    const drops = Array.from({ length: 110 }, function (_, i) {
      return { on: false, x: 0, y: 0, len: 0, sp: 0, near: i % 3 === 0 };
    });
    const glider = { on: false, t: 0, dur: 0, y: 0, size: 0, next: 4 };
    let dotSprite = null;
    let elapsed = 0;

    function makeDotSprite() {
      const c = document.createElement('canvas');
      c.width = c.height = 32;
      const g = c.getContext('2d');
      const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,240,196,1)');
      gr.addColorStop(0.35, 'rgba(255,216,154,.55)');
      gr.addColorStop(1, 'rgba(255,200,130,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 32, 32);
      return c;
    }

    function flash(peak, inMs, outMs, bg) {
      const el = document.getElementById('flash');
      if (!el) return;
      clearTimeout(flashTimer);
      el.style.background = bg || '#fff3da';
      el.style.transition = 'opacity ' + inMs + 'ms ease-out';
      el.style.opacity = String(peak);
      flashTimer = setTimeout(function () {
        el.style.transition = 'opacity ' + outMs + 'ms ease-in-out';
        el.style.opacity = '0';
        flashTimer = setTimeout(function () {
          el.style.background = '';
          el.style.transition = '';
        }, outMs + 40);
      }, inMs);
    }

    function resize() {
      if (!canvasEl || !layerEl) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      state.w = w; state.h = h;
      state.s = clamp(Math.min(w, h) / 720, 0.6, 1.6);
      canvasEl.width = Math.round(w * dpr);
      canvasEl.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      state.sun = { x: w * 0.81, y: h * 0.34 };
      layerEl.style.setProperty('--sx', state.sun.x.toFixed(0) + 'px');
      layerEl.style.setProperty('--sy', state.sun.y.toFixed(0) + 'px');
    }

    function resetDrop(d, slant, init) {
      const h = state.h;
      d.on = true;
      d.len = (d.near ? rng.range(16, 26) : rng.range(9, 15)) * state.s;
      d.sp = h * (d.near ? rng.range(1.25, 1.6) : rng.range(0.9, 1.2));
      d.y = init ? -rng.range(0, 0.45) * h - d.len : -d.len - rng.range(0, 0.08) * h;
      d.x = rng() * (state.w + slant * h) - slant * h;
    }

    function setOpacity(el, v) {
      if (!el) return;
      const s = v < 0.004 ? '0' : v.toFixed(3);
      if (el.style.opacity !== s) el.style.opacity = s;
    }

    function tick(now) {
      state.raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - state.last) / 1000 || 0.016);
      state.last = now;
      elapsed += dt;

      const k = 1 - Math.exp(-dt * 4.5);
      cur.rain += (target.rain - cur.rain) * k;
      cur.warm += (target.warm - cur.warm) * k;
      cur.wind += (target.wind - cur.wind) * k;

      setOpacity(mistEl, cur.rain * 0.48);
      setOpacity(amberEl, cur.warm * 0.42);
      setOpacity(sunEl, (0.14 + cur.warm * 0.35 + cur.wind * 0.08) * (1 - cur.rain * 0.65));

      ctx.clearRect(0, 0, state.w, state.h);

      // Sunlit dust motes
      const dustAlpha = (0.55 + cur.warm * 0.45) * (1 - cur.rain * 0.72);
      if (dustAlpha > 0.02) {
        if (!dotSprite) dotSprite = makeDotSprite();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < dust.length; i++) {
          const p = dust[i];
          p.x += (p.vx * (1 + cur.wind * 1.6)) * dt;
          p.y += (p.vy + Math.sin(elapsed * 0.45 + p.ph) * 0.002) * dt;
          if (p.x > 1.03) p.x = -0.03;
          if (p.y < 0.05) p.y = 0.85;
          const r = p.r * state.s * 3.2;
          ctx.globalAlpha = p.a * dustAlpha * (0.6 + 0.4 * Math.sin(elapsed * 1.4 + p.ph));
          ctx.drawImage(dotSprite, p.x * state.w - r, p.y * state.h - r, r * 2, r * 2);
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
      }

      // Coastal rain streaks driven by Rain fader
      const rainCount = Math.round(cur.rain * drops.length);
      const slant = 0.14 + cur.wind * 0.16;
      if (rainCount > 0) {
        ctx.strokeStyle = 'rgba(220,236,255,0.48)';
        ctx.lineCap = 'round';
        for (let i = 0; i < drops.length; i++) {
          const d = drops[i];
          if (i >= rainCount) { d.on = false; continue; }
          if (!d.on) resetDrop(d, slant, true);
          d.y += d.sp * dt;
          d.x += d.sp * slant * dt;
          if (d.y > state.h + d.len) resetDrop(d, slant, false);
          ctx.lineWidth = (d.near ? 1.35 : 0.85) * state.s;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + d.len * slant, d.y + d.len);
          ctx.stroke();
        }
      }

      // Distant gliding dawn paper plane across ocean horizon when Wind/Tide fader is up
      if (!glider.on) {
        glider.next -= dt * (0.5 + cur.wind * 1.8);
        if (glider.next <= 0 && cur.wind > 0.05) {
          glider.on = true;
          glider.t = 0;
          glider.dur = rng.range(7.5, 11.5);
          glider.y = rng.range(0.18, 0.44);
          glider.size = rng.range(10, 15) * state.s;
        }
      } else {
        glider.t += dt;
        const u = glider.t / glider.dur;
        if (u >= 1) {
          glider.on = false;
          glider.next = rng.range(5, 11);
        } else {
          const gx = (-0.06 + u * 1.12) * state.w;
          const gy = (glider.y - Math.sin(u * Math.PI) * 0.06 + Math.sin(u * 9) * 0.008) * state.h;
          const alpha = Math.sin(u * Math.PI) * (0.55 + cur.wind * 0.35);
          ctx.save();
          ctx.translate(gx, gy);
          ctx.rotate(-0.08 + Math.cos(u * 9) * 0.05);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#fff8ea';
          ctx.beginPath();
          ctx.moveTo(glider.size, 0);
          ctx.lineTo(-glider.size * 0.8, -glider.size * 0.42);
          ctx.lineTo(-glider.size * 0.35, 0);
          ctx.lineTo(-glider.size * 0.8, glider.size * 0.38);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          ctx.globalAlpha = 1;
        }
      }
    }

    function startLoop() {
      if (state.raf) return;
      state.last = performance.now();
      state.raf = requestAnimationFrame(tick);
    }

    function stopLoop() {
      if (state.raf) {
        cancelAnimationFrame(state.raf);
        state.raf = 0;
      }
    }

    function enterFinale(withFlash) {
      if (active) return;
      active = true;
      resize();
      if (withFlash) flash(0.45, 420, 1100);
      if (layerEl) layerEl.classList.add('on');
      startLoop();
    }

    function leaveFinale() {
      if (!active) return;
      active = false;
      if (layerEl) layerEl.classList.remove('on');
      stopLoop();
    }

    function getSunPos() {
      if (!active) return null;
      return { x: clamp(state.sun.x, state.w * 0.14, state.w * 0.92), y: clamp(state.sun.y, state.h * 0.14, state.h * 0.56) };
    }

    function pulseSunBloom() {
      const p = getSunPos() || { x: window.innerWidth * 0.82, y: window.innerHeight * 0.32 };
      flash(0.28, 260, 1500, 'radial-gradient(circle at ' + p.x.toFixed(0) + 'px ' + p.y.toFixed(0) + 'px,#fff3d6 0,rgba(255,241,212,.7) 30%,rgba(255,241,212,.25) 75%)');
    }

    function mount() {
      const style = document.createElement('style');
      style.textContent = DOCK_CSS;
      document.head.appendChild(style);

      layerEl = document.getElementById('dockLayer');
      if (!layerEl) return;
      // Clean out unused video/img elements if present in DOM
      const oldImg = document.getElementById('dockPoster');
      const oldVid = document.getElementById('dockVideo');
      if (oldImg) oldImg.remove();
      if (oldVid) oldVid.remove();

      mistEl = document.getElementById('dockMist');
      amberEl = document.getElementById('dockAmber');
      sunEl = document.getElementById('dockSun');
      canvasEl = document.getElementById('dockAtmo');
      ctx = canvasEl.getContext('2d');

      resize();
      window.addEventListener('resize', resize);
      window.addEventListener('mixer:fader', function (e) {
        const d = e.detail || {};
        target.rain = clamp(+d.rain || 0, 0, 1);
        target.warm = clamp(+d.warm || 0, 0, 1);
        target.wind = clamp(+d.wind || 0, 0, 1);
      });
      window.addEventListener('director:beat', function (e) {
        const d = e.detail || {};
        const isRooftop = d.chapter && d.chapter.id === 'rooftop';
        const idx = d.beat ? d.beat.localIndex : -1;
        if (isRooftop && idx >= 5) {
          enterFinale(idx === 5);
        } else {
          leaveFinale();
        }
      });
    }

    return {
      mount: mount,
      getSunPos: getSunPos,
      pulseSunBloom: pulseSunBloom
    };
  };
})(window);
