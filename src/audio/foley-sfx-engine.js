/**
 * 潮汐来信 · TideLetter (中国石油大学（华东）· 青岛唐岛湾版)
 * 电影级纯 Web Audio 拟音与校园场景音效引擎 (src/audio/foley-sfx-engine.js)
 *
 * 100% 离线零外部素材，纯浏览器实时物理建模合成：
 *  - 温暖大厅立体声脉冲混响 (ConvolverNode) + 动态压缩防削波主总线
 *  - 纸张与书信拟音：火漆脆裂、信封滑桌、钢笔纸面沙沙声、折纸/展信脆响、朱砂盖章落印
 *  - 青岛山海标志声效：黄海远岸雾笛、夏日玻璃风铃、海港铜钟、02:00 校园钟楼报时、半瓶海风玻璃轻碰
 *  - 章节交互物理拟音：复古台灯拉线开关、铁艺南门铰链吱呀、操场大灯继电器合闸、雨伞弹开、打包胶带撕拉
 *  - 自然气候拟音：秋叶沙沙翻滚、冬雪晶铃与化雪滴答、远岸柔和海雷、石阶/雨地/天台脚步声
 *  - 界面与留念拟音：单反双段机械快门、温润瓷木按键、羊皮卷面板展开、纸飞机跃迁与日出和弦
 */
(function (global) {
  'use strict';

  const SFX_KEY = 'tideletter.sfx';

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function makeRng(seed) {
    let n = seed | 0;
    const f = function () {
      n = (n + 1831565813) | 0;
      let t = Math.imul(n ^ (n >>> 15), 1 | n);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.range = function (a, b) { return a + (b - a) * f(); };
    f.pick = function (arr) { return arr[Math.floor(f() * arr.length) % arr.length]; };
    return f;
  }

  global.createTideFoleySFX = function (deps) {
    const getCtx = deps.getCtx;
    const isAudioReady = deps.isAudioReady;

    const rng = makeRng(20261220);

    let ready = false;
    let dryBus = null;
    let wetSend = null;
    let masterGain = null;
    let whiteBuf = null;
    let pinkBuf = null;

    let muted = false;
    let enabled = true;
    try {
      const saved = localStorage.getItem(SFX_KEY);
      if (saved === '0') enabled = false;
    } catch (_) {}

    // Throttle timestamps & scheduled beat timers
    const lastPlayed = {};
    let beatTimers = [];
    let activeChapter = '';

    function canPlay(tag, cooldownMs) {
      const now = performance.now();
      if (cooldownMs && lastPlayed[tag] && now - lastPlayed[tag] < cooldownMs) return false;
      lastPlayed[tag] = now;
      return true;
    }

    function clearBeatTimers() {
      for (let i = 0; i < beatTimers.length; i++) clearTimeout(beatTimers[i]);
      beatTimers = [];
    }

    function sched(ms, fn) {
      const id = setTimeout(fn, ms);
      beatTimers.push(id);
      return id;
    }

    function buildNoiseBuffers(ctx) {
      const sr = ctx.sampleRate;
      const wLen = Math.round(sr * 2.0);
      whiteBuf = ctx.createBuffer(2, wLen, sr);
      for (let c = 0; c < 2; c++) {
        const d = whiteBuf.getChannelData(c);
        const r = makeRng(1953 + c * 409);
        for (let i = 0; i < wLen; i++) d[i] = r() * 2 - 1;
      }

      const pLen = Math.round(sr * 3.0);
      pinkBuf = ctx.createBuffer(2, pLen, sr);
      for (let c = 0; c < 2; c++) {
        const d = pinkBuf.getChannelData(c);
        const r = makeRng(7331 + c * 613);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < pLen; i++) {
          const w = r() * 2 - 1;
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.96900 * b2 + w * 0.1538520;
          b3 = 0.86650 * b3 + w * 0.3104856;
          b4 = 0.55000 * b4 + w * 0.5329522;
          b5 = -0.7616 * b5 - w * 0.0168980;
          d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
          b6 = w * 0.115926;
        }
      }
    }

    function buildHallImpulse(ctx) {
      const sr = ctx.sampleRate;
      const dur = 1.35;
      const len = Math.round(sr * dur);
      const buf = ctx.createBuffer(2, len, sr);
      for (let c = 0; c < 2; c++) {
        const d = buf.getChannelData(c);
        const r = makeRng(9001 + c * 317);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / len;
          const env = Math.pow(1 - t, 2.75);
          const raw = (r() * 2 - 1) * env;
          lp = lp * 0.62 + raw * 0.38;
          d[i] = lp * 0.52;
        }
      }
      return buf;
    }

    function ensureGraph() {
      if (!isAudioReady()) return false;
      const ctx = getCtx();
      if (!ctx) return false;
      if (ctx.state === 'suspended') {
        try { ctx.resume(); } catch (_) {}
      }
      if (ready && dryBus) return true;

      buildNoiseBuffers(ctx);

      const warmLp = ctx.createBiquadFilter();
      warmLp.type = 'lowpass';
      warmLp.frequency.value = 10500;
      warmLp.Q.value = 0.5;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 3.2;
      comp.attack.value = 0.008;
      comp.release.value = 0.18;

      masterGain = ctx.createGain();
      masterGain.gain.value = (muted || !enabled) ? 0 : 0.92;

      dryBus = ctx.createGain();
      dryBus.gain.value = 1.0;

      wetSend = ctx.createGain();
      wetSend.gain.value = 0.34;

      const conv = ctx.createConvolver();
      conv.buffer = buildHallImpulse(ctx);

      const wetLp = ctx.createBiquadFilter();
      wetLp.type = 'lowpass';
      wetLp.frequency.value = 3600;

      dryBus.connect(warmLp);
      wetSend.connect(conv);
      conv.connect(wetLp);
      wetLp.connect(warmLp);

      warmLp.connect(comp);
      comp.connect(masterGain);
      masterGain.connect(ctx.destination);

      ready = true;
      return true;
    }

    function active() {
      return enabled && !muted && ensureGraph();
    }

    function syncGain() {
      const ctx = getCtx();
      if (!ctx || !masterGain) return;
      const target = (muted || !enabled) ? 0 : 0.92;
      masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
    }

    function makePan(ctx, panVal) {
      if (typeof ctx.createStereoPanner === 'function') {
        const p = ctx.createStereoPanner();
        p.pan.value = clamp(panVal || 0, -0.85, 0.85);
        return p;
      }
      return ctx.createGain();
    }

    function route(node, ctx, opts) {
      const panVal = opts && opts.pan ? opts.pan : 0;
      const wet = opts && opts.wet !== undefined ? opts.wet : 0.22;
      const panner = makePan(ctx, panVal);
      node.connect(panner);
      panner.connect(dryBus);
      if (wet > 0.01) {
        const wg = ctx.createGain();
        wg.gain.value = wet;
        panner.connect(wg);
        wg.connect(wetSend);
        return function () { try { panner.disconnect(); wg.disconnect(); } catch (_) {} };
      }
      return function () { try { panner.disconnect(); } catch (_) {} };
    }

    // Filtered noise burst helper
    function noiseBurst(opts) {
      if (!active()) return;
      const ctx = getCtx();
      const now = ctx.currentTime + (opts.at || 0);
      const dur = opts.dur || 0.14;
      const src = ctx.createBufferSource();
      src.buffer = opts.pink ? pinkBuf : whiteBuf;
      const offset = rng() * Math.max(0.1, src.buffer.duration - dur - 0.1);

      const flt = ctx.createBiquadFilter();
      flt.type = opts.filter || 'bandpass';
      flt.frequency.setValueAtTime(opts.freq || 1800, now);
      if (opts.freqEnd) {
        flt.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freqEnd), now + dur);
      }
      flt.Q.value = opts.q || 1.2;

      const g = ctx.createGain();
      const peak = Math.max(0.0005, opts.gain || 0.14);
      const atk = Math.min(opts.attack || 0.012, dur * 0.45);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(peak, now + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(flt);
      flt.connect(g);
      const cleanup = route(g, ctx, { pan: opts.pan || 0, wet: opts.wet !== undefined ? opts.wet : 0.18 });

      src.start(now, offset, dur + 0.04);
      src.onended = function () {
        try { src.disconnect(); flt.disconnect(); g.disconnect(); cleanup(); } catch (_) {}
      };
    }

    // Tone voice helper
    function tone(opts) {
      if (!active()) return;
      const ctx = getCtx();
      const now = ctx.currentTime + (opts.at || 0);
      const dur = opts.dur || 0.4;
      const osc = ctx.createOscillator();
      osc.type = opts.type || 'sine';
      const f0 = opts.freq || midiToFreq(opts.midi || 69);
      osc.frequency.setValueAtTime(f0, now);
      if (opts.freqEnd) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), now + (opts.glideDur || dur));
      }

      const g = ctx.createGain();
      const peak = Math.max(0.0004, opts.gain || 0.1);
      const atk = Math.min(opts.attack || 0.01, dur * 0.4);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(peak, now + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      let tail = g;
      let lp = null;
      if (opts.lp) {
        lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = opts.lp;
        osc.connect(lp);
        lp.connect(g);
      } else {
        osc.connect(g);
      }
      const cleanup = route(tail, ctx, { pan: opts.pan || 0, wet: opts.wet !== undefined ? opts.wet : 0.35 });

      osc.start(now);
      osc.stop(now + dur + 0.05);
      osc.onended = function () {
        try { osc.disconnect(); if (lp) lp.disconnect(); g.disconnect(); cleanup(); } catch (_) {}
      };
    }

    // =========================================================================
    // 1. 纸张、书信与印章拟音
    // =========================================================================

    function waxSeal() {
      if (!active() || !canPlay('waxSeal', 180)) return;
      // Brittle wax snap + micro-cracks + soft envelope pop
      noiseBurst({ freq: 2900, freqEnd: 1100, q: 2.2, dur: 0.045, attack: 0.003, gain: 0.24, wet: 0.12 });
      noiseBurst({ at: 0.028, freq: 4400, freqEnd: 2100, q: 3.0, dur: 0.032, attack: 0.002, gain: 0.16, pan: 0.15, wet: 0.12 });
      tone({ freq: 210, freqEnd: 78, dur: 0.09, attack: 0.004, gain: 0.16, type: 'triangle', wet: 0.15 });
      noiseBurst({ at: 0.07, pink: true, freq: 1450, freqEnd: 2400, q: 1.0, dur: 0.18, attack: 0.02, gain: 0.12, wet: 0.2 });
    }

    function paperSlide() {
      if (!active() || !canPlay('paperSlide', 140)) return;
      noiseBurst({ pink: true, freq: 1150, freqEnd: 2300, q: 0.9, dur: 0.22, attack: 0.035, gain: 0.14, pan: -0.15, wet: 0.16 });
      noiseBurst({ at: 0.06, freq: 3100, freqEnd: 1900, q: 1.8, dur: 0.14, attack: 0.02, gain: 0.08, pan: 0.12, wet: 0.12 });
    }

    function paperFold(step) {
      if (!active() || !canPlay('paperFold', 70)) return;
      const k = (step || 0) % 6;
      const baseF = 1900 + k * 240 + rng.range(-120, 120);
      const pan = rng.range(-0.28, 0.28);
      // Crisp crease snap + paper rub
      noiseBurst({ freq: baseF, freqEnd: baseF * 0.62, q: 1.8, dur: 0.065, attack: 0.004, gain: 0.22, pan: pan, wet: 0.12 });
      noiseBurst({ at: 0.032, pink: true, freq: baseF * 1.15, freqEnd: baseF * 1.55, q: 1.1, dur: 0.12, attack: 0.015, gain: 0.12, pan: -pan * 0.5, wet: 0.14 });
      // Subtle resonant wooden desk knuckle tap
      tone({ freq: 185 + k * 14, freqEnd: 92, dur: 0.055, attack: 0.003, gain: 0.065, type: 'sine', pan: pan, wet: 0.12 });
    }

    function paperUnfold(step) {
      if (!active() || !canPlay('paperUnfold', 75)) return;
      const k = (step || 0) % 6;
      const baseF = 1650 + k * 210;
      noiseBurst({ pink: true, freq: baseF * 0.85, freqEnd: baseF * 1.45, q: 0.95, dur: 0.16, attack: 0.022, gain: 0.17, pan: rng.range(-0.25, 0.25), wet: 0.18 });
      noiseBurst({ at: 0.055, freq: 3400, freqEnd: 2200, q: 2.0, dur: 0.06, attack: 0.006, gain: 0.10, wet: 0.14 });
    }

    function penScratch() {
      if (!active() || !canPlay('penScratch', 55)) return;
      const pan = rng.range(-0.18, 0.22);
      const f = rng.range(2600, 4100);
      noiseBurst({ freq: f, freqEnd: f * rng.range(0.75, 1.28), q: 3.4, dur: rng.range(0.036, 0.068), attack: 0.006, gain: rng.range(0.07, 0.115), pan: pan, wet: 0.08 });
    }

    function stampThud() {
      if (!active() || !canPlay('stampThud', 220)) return;
      // Resonant red seal wooden chop + crisp paper press + warm verification bell
      tone({ freq: 155, freqEnd: 54, dur: 0.14, attack: 0.004, gain: 0.26, type: 'triangle', wet: 0.2 });
      noiseBurst({ freq: 920, freqEnd: 460, q: 1.5, dur: 0.05, attack: 0.003, gain: 0.18, wet: 0.15 });
      tone({ at: 0.05, midi: 79, dur: 0.9, attack: 0.01, gain: 0.085, type: 'sine', wet: 0.55 });
      tone({ at: 0.11, midi: 84, dur: 1.15, attack: 0.012, gain: 0.075, type: 'sine', wet: 0.6 });
    }

    // =========================================================================
    // 2. 纸飞机与海风动态拟音
    // =========================================================================

    function whooshLaunch(bright) {
      if (!active() || !canPlay('whooshLaunch', 260)) return;
      const hi = bright ? 2100 : 1450;
      noiseBurst({ pink: true, freq: 260, freqEnd: hi, q: 1.1, dur: 0.42, attack: 0.08, gain: 0.24, pan: -0.25, wet: 0.32 });
      noiseBurst({ at: 0.14, pink: true, freq: hi * 0.95, freqEnd: 340, q: 0.95, dur: 0.58, attack: 0.06, gain: 0.18, pan: 0.35, wet: 0.4 });
      // Crisp paper wing flutter
      noiseBurst({ at: 0.06, freq: 2700, freqEnd: 1800, q: 2.2, dur: 0.09, attack: 0.008, gain: 0.11, wet: 0.2 });
      if (bright) {
        [72, 76, 79, 84, 88].forEach(function (m, i) {
          tone({ at: 0.12 + i * 0.065, midi: m, dur: 1.1, attack: 0.015, gain: 0.055, type: 'sine', pan: -0.3 + i * 0.15, wet: 0.65 });
        });
      }
    }

    function planeLand() {
      if (!active() || !canPlay('planeLand', 260)) return;
      noiseBurst({ pink: true, freq: 1350, freqEnd: 780, q: 1.4, dur: 0.12, attack: 0.015, gain: 0.11, wet: 0.2 });
      noiseBurst({ at: 0.09, freq: 2100, freqEnd: 1100, q: 2.0, dur: 0.045, attack: 0.004, gain: 0.12, wet: 0.16 });
      tone({ at: 0.09, freq: 130, freqEnd: 72, dur: 0.065, attack: 0.003, gain: 0.075, type: 'sine', wet: 0.15 });
    }

    function gustSwish(strength) {
      if (!active() || !canPlay('gustSwish', 350)) return;
      const s = clamp(strength || 0.75, 0.25, 1.3);
      noiseBurst({ pink: true, freq: 340, freqEnd: 1150, q: 0.85, dur: 0.72, attack: 0.22, gain: 0.16 * s, pan: -0.35, wet: 0.38 });
      noiseBurst({ at: 0.35, pink: true, freq: 1050, freqEnd: 290, q: 0.85, dur: 0.88, attack: 0.12, gain: 0.13 * s, pan: 0.35, wet: 0.42 });
    }

    // =========================================================================
    // 3. 青岛山海标志性氛围音效（雾笛、玻璃风铃、海港铜钟、钟楼报时）
    // =========================================================================

    function foghorn(distant) {
      if (!active() || !canPlay('foghorn', 1800)) return;
      const scale = distant ? 0.58 : 0.88;
      const base = distant ? 92.5 : 98.0; // Warm G2 / F#2 Yellow Sea ship horn
      const dur = distant ? 2.9 : 3.4;
      const pan = rng.range(-0.45, 0.45);
      // Detuned dual sawtooth + fifth harmonic through velvet lowpass
      [
        [base, 0.085 * scale, 'sawtooth', 320],
        [base * 1.006, 0.065 * scale, 'sawtooth', 300],
        [base * 1.498, 0.048 * scale, 'triangle', 460],
        [base * 2.0, 0.025 * scale, 'sine', 620]
      ].forEach(function (v) {
        tone({ freq: v[0], freqEnd: v[0] * 0.985, glideDur: dur, dur: dur, attack: 0.55, gain: v[1], type: v[2], lp: v[3], pan: pan, wet: 0.72 });
      });
    }

    function windChime(count) {
      if (!active() || !canPlay('windChime', 420)) return;
      // Glass furin windbell with delicate crystalline partials
      const n = count || (2 + Math.floor(rng() * 3));
      const notes = [2093, 2349, 2637, 3136, 3520, 4186];
      for (let i = 0; i < n; i++) {
        const at = i * rng.range(0.11, 0.24);
        const f = rng.pick(notes) * rng.range(0.992, 1.008);
        const pan = rng.range(-0.55, 0.55);
        const v = rng.range(0.032, 0.056);
        tone({ at: at, freq: f, dur: rng.range(1.1, 1.9), attack: 0.005, gain: v, type: 'sine', pan: pan, wet: 0.7 });
        tone({ at: at, freq: f * 2.71, dur: 0.55, attack: 0.004, gain: v * 0.26, type: 'sine', pan: pan, wet: 0.65 });
      }
    }

    function harborBell(baseFreq) {
      if (!active() || !canPlay('harborBell', 600)) return;
      const f = baseFreq || 523.25; // C5 maritime / campus brass bell
      const partials = [
        [1.0, 0.11, 2.4],
        [2.0, 0.055, 1.7],
        [2.756, 0.036, 1.15],
        [4.07, 0.018, 0.7]
      ];
      const pan = rng.range(-0.3, 0.3);
      partials.forEach(function (p) {
        tone({ freq: f * p[0], dur: p[2], attack: 0.006, gain: p[1], type: 'sine', pan: pan, wet: 0.68 });
      });
    }

    function clockChime(strikes) {
      if (!active() || !canPlay('clockChime', 1500)) return;
      const count = strikes || 2; // 02:00 campus clock tower
      for (let i = 0; i < count; i++) {
        const at = i * 1.45;
        const f = 293.66; // Deep warm D4 tower bell
        [
          [1.0, 0.115, 2.9],
          [1.5, 0.04, 1.9],
          [2.0, 0.055, 1.8],
          [2.76, 0.025, 1.0]
        ].forEach(function (p) {
          tone({ at: at, freq: f * p[0], dur: p[2], attack: 0.012, gain: p[1], type: 'sine', pan: -0.25, wet: 0.78 });
        });
      }
    }

    function bottleClink() {
      if (!active() || !canPlay('bottleClink', 400)) return;
      // Half a bottle of Tangdao Bay sea breeze — delicate glass chime
      [0, 0.13].forEach(function (at, idx) {
        const f = idx === 0 ? 1860 : 2140;
        tone({ at: at, freq: f, dur: 0.42, attack: 0.003, gain: 0.055, type: 'sine', pan: 0.2, wet: 0.55 });
        tone({ at: at, freq: f * 1.62, dur: 0.24, attack: 0.002, gain: 0.028, type: 'sine', pan: 0.2, wet: 0.5 });
      });
    }

    // =========================================================================
    // 4. 章节互动物理拟音（台灯、南门铁门、操场大灯、雨伞、胶带、光环）
    // =========================================================================

    function lampPull() {
      if (!active() || !canPlay('lampPull', 160)) return;
      // Brass pull-chain click-clack + warm low tungsten hum bloom
      noiseBurst({ freq: 3800, freqEnd: 1800, q: 3.5, dur: 0.024, attack: 0.002, gain: 0.24, wet: 0.1 });
      noiseBurst({ at: 0.048, freq: 2900, freqEnd: 1400, q: 2.8, dur: 0.028, attack: 0.002, gain: 0.19, wet: 0.12 });
      tone({ at: 0.05, freq: 120, dur: 0.85, attack: 0.14, gain: 0.055, type: 'sine', wet: 0.25 });
      tone({ at: 0.08, freq: 240, dur: 0.65, attack: 0.12, gain: 0.028, type: 'triangle', wet: 0.3 });
    }

    function gateCreak(step) {
      if (!active() || !canPlay('gateCreak', 140)) return;
      const k = clamp(step || 0, 0, 4);
      const base = 180 + k * 28;
      // Metallic wrought-iron hinge resonant squeak + heavy stone grind
      tone({ freq: base, freqEnd: base * 1.18, dur: 0.34, attack: 0.05, gain: 0.07, type: 'sawtooth', lp: 920, pan: -0.2, wet: 0.42 });
      tone({ freq: base * 2.42, freqEnd: base * 2.15, dur: 0.28, attack: 0.04, gain: 0.04, type: 'triangle', lp: 1500, pan: 0.2, wet: 0.45 });
      noiseBurst({ pink: true, freq: 320 + k * 50, freqEnd: 180, q: 1.6, dur: 0.38, attack: 0.06, gain: 0.16, wet: 0.3 });
    }

    function gateOpenTriumph() {
      if (!active() || !canPlay('gateOpenTriumph', 500)) return;
      // Iron latch release + warm breeze + campus welcome bell
      noiseBurst({ freq: 1800, freqEnd: 720, q: 2.4, dur: 0.09, attack: 0.005, gain: 0.22, wet: 0.25 });
      tone({ freq: 112, freqEnd: 58, dur: 0.22, attack: 0.005, gain: 0.2, type: 'triangle', wet: 0.25 });
      gustSwish(0.9);
      sched(160, function () { harborBell(587.33); });
    }

    function stadiumSwitch(combo, isPerfect) {
      if (!active() || !canPlay('stadiumSwitch', 60)) return;
      const idx = (combo || 0) % 8;
      const scale = [60, 62, 64, 67, 69, 72, 74, 76];
      // Heavy industrial breaker CLACK + warm halogen ignition hum
      noiseBurst({ freq: 2600, freqEnd: 950, q: 2.0, dur: 0.036, attack: 0.002, gain: 0.26, wet: 0.15 });
      tone({ freq: 140, freqEnd: 65, dur: 0.08, attack: 0.003, gain: 0.18, type: 'triangle', wet: 0.18 });
      tone({ at: 0.025, freq: 100, freqEnd: 200, dur: 0.32, attack: 0.05, gain: 0.06, type: 'sine', wet: 0.3 });
      // Ascending harmonic chime
      const m = scale[idx];
      tone({ at: 0.02, midi: m + 12, dur: 0.9, attack: 0.01, gain: 0.09, type: 'triangle', pan: -0.35 + idx * 0.1, wet: 0.55 });
      if (isPerfect) {
        tone({ at: 0.06, midi: m + 19, dur: 1.15, attack: 0.012, gain: 0.075, type: 'sine', pan: 0.3, wet: 0.65 });
        tone({ at: 0.11, midi: m + 24, dur: 1.25, attack: 0.012, gain: 0.055, type: 'sine', pan: -0.3, wet: 0.7 });
      }
    }

    function stadiumFullSurge() {
      if (!active() || !canPlay('stadiumFullSurge', 600)) return;
      // Cascading floodlight relays lighting up all towers
      [0, 0.09, 0.17, 0.26, 0.36].forEach(function (at, i) {
        noiseBurst({ at: at, freq: 2400 + i * 240, freqEnd: 1100, q: 2.2, dur: 0.03, attack: 0.002, gain: 0.16, pan: -0.5 + i * 0.25, wet: 0.2 });
      });
      // Warm glowing stadium floodlight chord swell
      [48, 55, 60, 64, 67, 72].forEach(function (m, i) {
        tone({ at: 0.15 + i * 0.05, midi: m, dur: 2.6, attack: 0.28, gain: 0.058, type: 'triangle', lp: 2200, pan: -0.4 + i * 0.16, wet: 0.65 });
      });
    }

    function lightRingHit(combo) {
      if (!active() || !canPlay('lightRingHit', 75)) return;
      const notes = [72, 74, 76, 79, 81, 84, 86, 88];
      const m = notes[(combo || 0) % notes.length];
      const pan = rng.range(-0.35, 0.35);
      // Air shimmer whoosh + bright crystal chime
      noiseBurst({ pink: true, freq: 1400, freqEnd: 2900, q: 1.4, dur: 0.14, attack: 0.02, gain: 0.11, pan: pan, wet: 0.35 });
      tone({ midi: m, dur: 1.0, attack: 0.008, gain: 0.085, type: 'sine', pan: pan, wet: 0.62 });
      tone({ at: 0.045, midi: m + 7, dur: 0.85, attack: 0.008, gain: 0.055, type: 'sine', pan: -pan, wet: 0.65 });
    }

    function umbrellaOpen() {
      if (!active() || !canPlay('umbrellaOpen', 220)) return;
      // Mechanical catch click + taut nylon canopy WHOOMP-SNAP
      noiseBurst({ freq: 3400, freqEnd: 1600, q: 3.0, dur: 0.025, attack: 0.002, gain: 0.22, wet: 0.1 });
      noiseBurst({ at: 0.022, pink: true, freq: 520, freqEnd: 1650, q: 1.0, dur: 0.18, attack: 0.018, gain: 0.26, wet: 0.24 });
      tone({ at: 0.03, freq: 145, freqEnd: 68, dur: 0.11, attack: 0.005, gain: 0.16, type: 'sine', wet: 0.2 });
    }

    function umbrellaClose() {
      if (!active() || !canPlay('umbrellaClose', 220)) return;
      noiseBurst({ pink: true, freq: 1400, freqEnd: 560, q: 1.1, dur: 0.15, attack: 0.015, gain: 0.16, wet: 0.18 });
      noiseBurst({ at: 0.11, freq: 2900, freqEnd: 1400, q: 3.2, dur: 0.02, attack: 0.002, gain: 0.14, wet: 0.1 });
    }

    function tapeZip() {
      if (!active() || !canPlay('tapeZip', 500)) return;
      // Graduation cardboard box packing tape pull & crisp tear
      noiseBurst({ freq: 2400, freqEnd: 4600, q: 2.6, dur: 0.36, attack: 0.04, gain: 0.16, pan: -0.15, wet: 0.14 });
      noiseBurst({ at: 0.37, freq: 3800, freqEnd: 1600, q: 2.2, dur: 0.055, attack: 0.003, gain: 0.22, pan: 0.2, wet: 0.12 });
    }

    // =========================================================================
    // 5. 四季自然与校园环境拟音（秋叶、冬雪、化雪水滴、远岸海雷、脚步声、门）
    // =========================================================================

    function leavesRustle() {
      if (!active() || !canPlay('leavesRustle', 500)) return;
      for (let i = 0; i < 6; i++) {
        noiseBurst({
          at: i * 0.14 + rng.range(0, 0.06),
          freq: rng.range(2400, 4800),
          freqEnd: rng.range(1600, 3200),
          q: 1.9,
          dur: rng.range(0.08, 0.17),
          attack: 0.015,
          gain: rng.range(0.075, 0.13),
          pan: rng.range(-0.6, 0.6),
          wet: 0.28
        });
      }
      gustSwish(0.65);
    }

    function snowSparkle() {
      if (!active() || !canPlay('snowSparkle', 500)) return;
      [84, 88, 91, 96, 98].forEach(function (m, i) {
        const pan = rng.range(-0.6, 0.6);
        tone({ at: i * 0.16 + rng.range(0, 0.08), midi: m, dur: 1.4, attack: 0.008, gain: 0.042, type: 'sine', pan: pan, wet: 0.78 });
      });
    }

    function snowDrop(count) {
      if (!active() || !canPlay('snowDrop', 380)) return;
      // Melting spring thaw water droplets (resonant upward pitch-bend plinks!)
      const n = count || 4;
      for (let i = 0; i < n; i++) {
        const at = i * rng.range(0.36, 0.62);
        const f = rng.range(680, 1180);
        tone({
          at: at,
          freq: f,
          freqEnd: f * 1.65,
          glideDur: 0.075,
          dur: 0.11,
          attack: 0.004,
          gain: rng.range(0.065, 0.105),
          type: 'sine',
          pan: rng.range(-0.5, 0.5),
          wet: 0.62
        });
      }
    }

    function distantThunder() {
      if (!active() || !canPlay('distantThunder', 2500)) return;
      // Soft rolling coastal thunder across Tangdao Bay (never harsh)
      noiseBurst({ pink: true, filter: 'lowpass', freq: 210, freqEnd: 82, q: 0.7, dur: 2.8, attack: 0.22, gain: 0.34, pan: -0.25, wet: 0.68 });
      noiseBurst({ at: 0.45, pink: true, filter: 'lowpass', freq: 175, freqEnd: 68, q: 0.8, dur: 2.5, attack: 0.35, gain: 0.25, pan: 0.3, wet: 0.74 });
      tone({ freq: 58, freqEnd: 38, dur: 2.2, attack: 0.25, gain: 0.11, type: 'sine', wet: 0.55 });
    }

    function footsteps(surface, count) {
      if (!active() || !canPlay('footsteps', 500)) return;
      const n = count || 4;
      const isWet = surface === 'wet';
      const isRoof = surface === 'rooftop';
      for (let i = 0; i < n; i++) {
        const at = i * 0.46 + rng.range(-0.02, 0.02);
        const pan = (i % 2 === 0 ? -0.16 : 0.16);
        tone({ at: at, freq: isRoof ? 118 : 102, freqEnd: 52, dur: 0.075, attack: 0.004, gain: 0.095, type: 'sine', pan: pan, wet: 0.22 });
        if (isWet) {
          noiseBurst({ at: at + 0.01, freq: 2400, freqEnd: 1200, q: 1.4, dur: 0.09, attack: 0.008, gain: 0.11, pan: pan, wet: 0.32 });
        } else {
          noiseBurst({ at: at + 0.01, pink: true, freq: isRoof ? 1500 : 1200, freqEnd: 680, q: 1.2, dur: 0.06, attack: 0.005, gain: 0.08, pan: pan, wet: 0.18 });
        }
      }
    }

    function libraryDoor() {
      if (!active() || !canPlay('libraryDoor', 500)) return;
      // Soft automatic glass door slide + cozy book page turn
      noiseBurst({ pink: true, freq: 580, freqEnd: 980, q: 1.3, dur: 0.55, attack: 0.12, gain: 0.13, wet: 0.3 });
      sched(420, function () { paperSlide(); });
    }

    // =========================================================================
    // 6. 交互界面与摄影留念拟音
    // =========================================================================

    function cameraShutter() {
      if (!active() || !canPlay('cameraShutter', 250)) return;
      // Authentic 2-stage mechanical SLR shutter (mirror up + curtain snap + warm chime)
      noiseBurst({ freq: 3600, freqEnd: 1400, q: 1.6, dur: 0.028, attack: 0.001, gain: 0.32, wet: 0.12 });
      tone({ freq: 260, freqEnd: 88, dur: 0.036, attack: 0.002, gain: 0.18, type: 'triangle', wet: 0.1 });
      noiseBurst({ at: 0.058, freq: 2900, freqEnd: 1100, q: 1.9, dur: 0.034, attack: 0.002, gain: 0.24, wet: 0.14 });
      tone({ at: 0.062, freq: 190, freqEnd: 72, dur: 0.045, attack: 0.002, gain: 0.14, type: 'triangle', wet: 0.12 });
      // Subtle celebratory polaroid sparkle
      tone({ at: 0.12, midi: 84, dur: 0.65, attack: 0.01, gain: 0.05, type: 'sine', wet: 0.55 });
      tone({ at: 0.18, midi: 91, dur: 0.85, attack: 0.01, gain: 0.04, type: 'sine', wet: 0.6 });
    }

    function uiClick() {
      if (!active() || !canPlay('uiClick', 45)) return;
      // Warm ceramic / cedar wood micro-tap
      tone({ freq: 680, freqEnd: 410, dur: 0.048, attack: 0.002, gain: 0.085, type: 'sine', wet: 0.2 });
      noiseBurst({ freq: 2800, freqEnd: 1600, q: 2.5, dur: 0.018, attack: 0.002, gain: 0.065, wet: 0.1 });
    }

    function uiHover() {
      if (!active() || !canPlay('uiHover', 95)) return;
      tone({ freq: 1180, freqEnd: 1320, dur: 0.042, attack: 0.004, gain: 0.024, type: 'sine', wet: 0.25 });
    }

    function panelOpen() {
      if (!active() || !canPlay('panelOpen', 180)) return;
      noiseBurst({ pink: true, freq: 620, freqEnd: 1850, q: 0.9, dur: 0.22, attack: 0.035, gain: 0.13, wet: 0.3 });
      tone({ midi: 72, dur: 0.48, attack: 0.015, gain: 0.055, type: 'sine', pan: -0.18, wet: 0.45 });
      tone({ at: 0.055, midi: 79, dur: 0.62, attack: 0.015, gain: 0.05, type: 'sine', pan: 0.18, wet: 0.5 });
    }

    function panelClose() {
      if (!active() || !canPlay('panelClose', 180)) return;
      noiseBurst({ pink: true, freq: 1550, freqEnd: 520, q: 0.9, dur: 0.18, attack: 0.02, gain: 0.10, wet: 0.25 });
      tone({ midi: 76, dur: 0.35, attack: 0.01, gain: 0.042, type: 'sine', wet: 0.35 });
      tone({ at: 0.045, midi: 72, dur: 0.42, attack: 0.01, gain: 0.038, type: 'sine', wet: 0.38 });
    }

    function mapFlyTo() {
      if (!active() || !canPlay('mapFlyTo', 280)) return;
      whooshLaunch(false);
      [74, 79, 86].forEach(function (m, i) {
        tone({ at: 0.05 + i * 0.06, midi: m, dur: 0.95, attack: 0.012, gain: 0.06, type: 'sine', pan: -0.25 + i * 0.25, wet: 0.6 });
      });
    }

    function sparkleToast() {
      if (!active() || !canPlay('sparkleToast', 180)) return;
      tone({ midi: 81, dur: 0.55, attack: 0.008, gain: 0.06, type: 'sine', pan: -0.15, wet: 0.55 });
      tone({ at: 0.075, midi: 88, dur: 0.85, attack: 0.008, gain: 0.055, type: 'sine', pan: 0.15, wet: 0.62 });
    }

    function sunriseBloom() {
      if (!active() || !canPlay('sunriseBloom', 900)) return;
      // Golden Tangdao Bay sunrise harmonic harp bloom
      [60, 64, 67, 71, 74, 79, 84].forEach(function (m, i) {
        tone({ at: i * 0.085, midi: m, dur: 2.6, attack: 0.03, gain: 0.058, type: 'sine', pan: -0.48 + i * 0.16, wet: 0.75 });
      });
      sched(420, function () { windChime(4); });
    }

    // =========================================================================
    // 7. 40 节拍自动导演编排（订阅 director:beat，为每一幕注入精准电影声景）
    // =========================================================================

    function handleBeat(detail) {
      if (!detail || !detail.beat || !detail.chapter) return;
      clearBeatTimers();
      const beatId = detail.beat.id || '';
      const chId = detail.chapter.id || '';
      const chapterChanged = activeChapter && activeChapter !== chId;
      activeChapter = chId;

      if (chapterChanged) {
        // Subtle transition sea breeze whoosh when crossing into a new chapter
        gustSwish(0.5);
      }

      switch (beatId) {
        // --- 序章：23:47 听潮窗台 ---
        case '夜·窗外':
          sched(650, function () { foghorn(true); });
          sched(2100, function () { windChime(2); });
          break;
        case '夜·书桌':
          sched(380, function () { paperSlide(); });
          break;
        case '夜·通知书':
          sched(280, function () { waxSeal(); });
          sched(950, function () { paperSlide(); });
          break;
        case '夜·放飞':
          whooshLaunch(true);
          break;

        // --- 第一章：18:20 石大南门 ---
        case '门·远眺':
          sched(500, function () { harborBell(493.88); });
          sched(1800, function () { windChime(3); });
          break;
        case '门·报到':
          sched(320, function () { footsteps('stone', 4); });
          break;
        case '门·紧闭':
          sched(240, function () { gateCreak(0); });
          break;
        case '门·穿越':
          whooshLaunch(true);
          break;
        case '门·深处':
          sched(450, function () { windChime(3); });
          break;

        // --- 间奏：秋去冬来 ---
        case '秋·叶落':
          sched(220, function () { leavesRustle(); });
          break;
        case '秋·入冬':
          sched(250, function () { windChime(3); });
          sched(1100, function () { snowSparkle(); });
          break;

        // --- 第二章：02:00 星夜操场 ---
        case '灯·夜幕操场':
          sched(500, function () { clockChime(2); });
          break;
        case '灯·看台':
          sched(350, function () { footsteps('stone', 3); });
          break;
        case '灯·满场':
          stadiumFullSurge();
          break;
        case '灯·远去':
          gustSwish(0.8);
          break;

        // --- 间奏：冬春之交 ---
        case '冬·雪后':
          sched(240, function () { snowSparkle(); });
          break;
        case '冬·化雪':
          sched(260, function () { snowDrop(5); });
          break;

        // --- 第三章：21:40 夜雨图书馆 ---
        case '雨·远眺':
          sched(550, function () { distantThunder(); });
          break;
        case '雨·淋湿':
          sched(350, function () { gustSwish(0.85); });
          break;
        case '雨·台阶':
          sched(260, function () { footsteps('wet', 4); });
          break;
        case '雨·抵达':
          sched(240, function () { libraryDoor(); });
          break;
        case '雨·云开':
          sched(420, function () { sunriseBloom(); });
          break;
        case '雨·暖光':
          sched(300, function () { windChime(3); });
          break;

        // --- 间奏：初夏 ---
        case '夏·蝉鸣':
          sched(260, function () { windChime(4); });
          break;
        case '夏·毕业前夜':
          sched(360, function () { tapeZip(); });
          sched(1450, function () { harborBell(440); });
          break;

        // --- 终章：05:40 观海天台 ---
        case '晨·云海':
          sched(520, function () { foghorn(false); });
          sched(1900, function () { windChime(3); });
          break;
        case '晨·天台':
          sched(3500, function () { planeLand(); });
          break;
        case '晨·四年':
          sched(260, function () { footsteps('rooftop', 4); });
          sched(2200, function () { bottleClink(); });
          break;
        case '晨·呼吸':
          sunriseBloom();
          break;
      }
    }

    window.addEventListener('director:beat', function (e) {
      handleBeat(e.detail);
    });

    // Global gentle tactile UI sound delegation (buttons, tabs, cards)
    document.addEventListener('click', function (e) {
      const btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn || btn.disabled) return;
      // Skip buttons that trigger their own dedicated cinematic SFX
      if (btn.id === 'snapBtn' || btn.id === 'skySnapBtn' || btn.id === 'noteSend' ||
          btn.id === 'mapBtn' || btn.id === 'guideBtn' || btn.id === 'startMapBtn' ||
          btn.id === 'startGuideBtn' || btn.id === 'cvQuickMap' || btn.id === 'cvQuickGuide' ||
          btn.id === 'cardMapBtn' || btn.id === 'cardGuideBtn' ||
          btn.classList.contains('cv-seal') || btn.classList.contains('cg-go')) {
        return;
      }
      uiClick();
    }, true);

    document.addEventListener('pointerover', function (e) {
      const el = e.target && e.target.closest ? e.target.closest('#tools button, #skybar button, #mixer .mx-play, #cguide .cg-tab, #cguide .cg-go') : null;
      if (el) uiHover();
    }, true);

    function setMuted(flag) {
      muted = !!flag;
      syncGain();
    }

    function setEnabled(flag) {
      enabled = !!flag;
      try { localStorage.setItem(SFX_KEY, enabled ? '1' : '0'); } catch (_) {}
      syncGain();
      window.dispatchEvent(new CustomEvent('sfx:toggle', { detail: { enabled: enabled } }));
    }

    function isEnabled() {
      return enabled;
    }

    return {
      unlock: ensureGraph,
      setMuted: setMuted,
      setEnabled: setEnabled,
      isEnabled: isEnabled,
      waxSeal: waxSeal,
      paperSlide: paperSlide,
      paperFold: paperFold,
      paperUnfold: paperUnfold,
      penScratch: penScratch,
      stampThud: stampThud,
      whooshLaunch: whooshLaunch,
      planeLand: planeLand,
      gustSwish: gustSwish,
      foghorn: foghorn,
      windChime: windChime,
      harborBell: harborBell,
      clockChime: clockChime,
      bottleClink: bottleClink,
      lampPull: lampPull,
      gateCreak: gateCreak,
      gateOpenTriumph: gateOpenTriumph,
      stadiumSwitch: stadiumSwitch,
      stadiumFullSurge: stadiumFullSurge,
      lightRingHit: lightRingHit,
      umbrellaOpen: umbrellaOpen,
      umbrellaClose: umbrellaClose,
      tapeZip: tapeZip,
      leavesRustle: leavesRustle,
      snowSparkle: snowSparkle,
      snowDrop: snowDrop,
      distantThunder: distantThunder,
      footsteps: footsteps,
      libraryDoor: libraryDoor,
      cameraShutter: cameraShutter,
      uiClick: uiClick,
      uiHover: uiHover,
      panelOpen: panelOpen,
      panelClose: panelClose,
      mapFlyTo: mapFlyTo,
      sparkleToast: sparkleToast,
      sunriseBloom: sunriseBloom
    };
  };
})(window);
