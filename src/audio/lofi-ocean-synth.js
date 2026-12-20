/**
 * 潮汐来信 · TideLetter
 * 100% 离线纯 Web Audio 生成式 Lo-Fi 配乐与青岛滨海声景引擎 (src/audio/lofi-ocean-synth.js)
 *
 * 零外部音频文件依赖，纯浏览器实时合成：
 *  1. 5 首独立和声与调性的生成式 Lo-Fi 章节乐曲（Rhodes 电钢和弦 + 温暖贝斯 + 柔和爵士鼓 + 五声音阶拨弦）
 *  2. 实时青岛滨海声景合成器（双无理数 LFO 拍岸海浪声 + 空间回声海鸥鸣叫 + 远岸海港微鸣）
 *  2b. 校园自然声景（夏夜蝉鸣 / 海湾长风 / 夜虫低鸣 / 晨鸟初啼），随八幕章节自然淡入淡出，
 *      峰值刻意压低、绝不喧宾夺主，可由混音台独立推子覆盖
 *  3. 自动互动节拍闪避 (62%)、平滑跨章淡入淡出、终章放飞高潮渐强 (swell)、8小节卡拍「滨海串烧」
 *  4. 「滨海毕业混音台」UI（8 推子：海雾·雨幕 / 暖音·黑胶 / 潮汐·海鸥 / 主音乐量 / 蝉鸣 / 长风 / 夜虫 / 晨鸟）
 */
(function (global) {
  'use strict';

  const MUTE_KEY = 'tideletter.muted';
  const DEFAULT_VOL = 0.82;
  const DUCK_RATIO = 0.62;
  const BASE_BGM_GAIN = 0.36;

  const HAS_EMBEDDED_BGM = !!(global.TIDE_EMBEDDED_BGM_B64 && global.TIDE_EMBEDDED_BGM_B64.length > 64);

  // 内置校园原声主题曲 + 5 首原创青岛海滨校园 Lo-Fi 乐章参数
  const TRACKS = (HAS_EMBEDDED_BGM ? [{
    id: 'theme',
    title: '内置原声 · 校园主题曲',
    mark: '韵',
    bpm: 72,
    key: '内置原声',
    isEmbedded: true,
    surfDefault: 0.12
  }] : []).concat([
    {
      id: 'ch0',
      title: '听潮窗台 · 第一夜',
      mark: '信',
      bpm: 60,
      key: 'Cmaj7',
      chords: [
        [48, 55, 59, 64, 67], // Cmaj7
        [45, 52, 55, 59, 64], // Am9
        [41, 48, 52, 57, 60], // Fmaj7
        [43, 50, 55, 59, 62]  // G6
      ],
      scale: [60, 62, 64, 67, 69, 72, 74, 76],
      drumDensity: 0.45,
      melodyRate: 0.35,
      surfDefault: 0.16
    },
    {
      id: 'ch1',
      title: '海风南门 · 橘子海',
      mark: '门',
      bpm: 71,
      key: 'Fmaj9',
      chords: [
        [41, 48, 52, 55, 57], // Fmaj9
        [43, 50, 53, 57, 60], // G9sus4
        [45, 52, 55, 60, 64], // Am7
        [40, 47, 50, 55, 59]  // Em7
      ],
      scale: [65, 67, 69, 72, 74, 77, 79],
      drumDensity: 0.72,
      melodyRate: 0.45,
      surfDefault: 0.10
    },
    {
      id: 'ch2',
      title: '星夜操场 · 深夜灯',
      mark: '灯',
      bpm: 72,
      key: 'C → F',
      chords: [
        [48, 55, 59, 62, 64], // Cmaj9
        [45, 52, 57, 60, 64], // Am7
        [41, 48, 53, 57, 60], // Fmaj7
        [43, 50, 53, 57, 59]  // G13
      ],
      scale: [60, 64, 67, 69, 71, 72, 74, 76],
      drumDensity: 0.85,
      melodyRate: 0.50,
      surfDefault: 0.04
    },
    {
      id: 'ch3',
      title: '夜雨书馆 · 十月雨',
      mark: '伞',
      bpm: 61.5,
      key: 'Dm9',
      chords: [
        [50, 53, 57, 60, 64], // Dm9
        [43, 50, 53, 59, 64], // G13
        [45, 52, 55, 59, 64], // Am9
        [41, 48, 52, 57, 60]  // Fmaj7
      ],
      scale: [57, 60, 62, 64, 67, 69, 72],
      drumDensity: 0.55,
      melodyRate: 0.40,
      surfDefault: 0.04
    },
    {
      id: 'ch4',
      title: '观海天台 · 黄海晨',
      mark: '潮',
      bpm: 67,
      key: 'Cmaj9',
      chords: [
        [41, 48, 52, 57, 64], // Fmaj7(#11)
        [43, 50, 55, 59, 64], // G6
        [45, 52, 55, 59, 64], // Am9
        [48, 55, 59, 64, 67]  // Cmaj7
      ],
      scale: [60, 62, 64, 67, 69, 72, 74, 76, 79],
      drumDensity: 0.78,
      melodyRate: 0.56,
      surfDefault: 0.18
    }
  ]);

  const TRACK_MAP = Object.fromEntries(TRACKS.map(function (t) { return [t.id, t]; }));
  const CHAPTER_SURF = {
    prologue: 0.22,
    gate: 0.14,
    'interlude-autumn': 0.10,
    playground: 0.05,
    'interlude-winter': 0.05,
    library: 0.06,
    'interlude-summer': 0.13,
    rooftop: 0.28
  };
  const CHAPTER_TO_TRACK = HAS_EMBEDDED_BGM ? {
    prologue: 'theme',
    gate: 'theme',
    'interlude-autumn': 'theme',
    playground: 'theme',
    'interlude-winter': 'theme',
    library: 'theme',
    'interlude-summer': 'theme',
    rooftop: 'theme'
  } : {
    prologue: 'ch0',
    gate: 'ch1',
    'interlude-autumn': 'ch1',
    playground: 'ch2',
    'interlude-winter': 'ch2',
    library: 'ch3',
    'interlude-summer': 'ch3',
    rooftop: 'ch4'
  };

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  // Deterministic PRNG for natural vinyl/surf texture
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

  /**
   * 创建一个绑定到核心 AudioContext 工具集的滨海 Lo-Fi 引擎
   */
  global.createTideAudioModule = function (deps) {
    const getCtx = deps.getCtx;
    const getBgmBus = deps.getBgmBus;
    const getFxBus = deps.getFxBus;
    const playTone = deps.playTone;
    const createNoiseLoop = deps.createNoiseLoop;
    const createRainEngine = deps.createRainEngine;
    const isAudioReady = deps.isAudioReady;

    const rng = makeRng(202606);

    let ready = false;
    let duckGain = null;
    let synthGain = null;
    let themeGain = null;
    let warmFilter = null;
    let masterGain = null;
    let delayNode = null;
    let delayFb = null;
    let delayWet = null;
    let noiseBuffer = null;

    // Embedded offline MP3 soundtrack state
    let themeBuffer = null;
    let themeDecoding = false;
    let themeSource = null;
    let themeStopTimer = 0;
    let themeWantPlay = false;
    const THEME_BASE_GAIN = 1.85;

    let currentTrackId = null;
    let pendingTrackId = null;
    let mode = 'chapter'; // 'chapter' | 'mixer'
    let chapterTrackId = null;
    let muted = false;
    let musicVol = DEFAULT_VOL;
    let ducked = false;
    let climaxLevel = 0;

    // Sequencer state
    let seqTimer = 0;
    let nextStepTime = 0;
    let stepIndex = 0;
    let barIndex = 0;

    // Background gentle coastal surf during chapters
    let coastalSurf = null;
    let chapterSurfTarget = 0.14;

    try {
      muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch (_) {}

    function smoothSet(param, val, tc) {
      const ctx = getCtx();
      if (!ctx || !param) return;
      param.setTargetAtTime(val, ctx.currentTime, tc || 0.15);
    }

    // Create stereo pink/brown coastal surf buffer
    function buildSurfNoiseBuffer(ctx) {
      const dur = 12;
      const len = Math.round(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        const r = makeRng(3017 + ch * 911);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < len; i++) {
          const w = r() * 2 - 1;
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.96900 * b2 + w * 0.1538520;
          b3 = 0.86650 * b3 + w * 0.3104856;
          b4 = 0.55000 * b4 + w * 0.5329522;
          b5 = -0.7616 * b5 - w * 0.0168980;
          const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.095;
          b6 = w * 0.115926;
          data[i] = pink;
        }
        // Seamless loop crossfade over last 0.2s
        const fade = Math.round(ctx.sampleRate * 0.2);
        for (let i = 0; i < fade; i++) {
          const k = i / fade;
          data[i] = data[i] * k + data[len - fade + i] * (1 - k);
        }
      }
      return buf;
    }

    function createOceanSurfController() {
      const ctx = getCtx();
      const dest = getFxBus();
      if (!ctx || !dest) return { setLevel: function () {}, stop: function () {} };

      const src = ctx.createBufferSource();
      src.buffer = buildSurfNoiseBuffer(ctx);
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 460;
      filter.Q.value = 0.7;

      const waveGain = ctx.createGain();
      waveGain.gain.value = 0.65;

      const levelGain = ctx.createGain();
      levelGain.gain.value = 0;

      // Two slow incommensurate LFOs for realistic ocean wave surge & recede
      const lfoA = ctx.createOscillator();
      lfoA.frequency.value = 0.095; // ~10.5s primary swell
      const lfoAFreq = ctx.createGain();
      lfoAFreq.gain.value = 320;
      const lfoAGain = ctx.createGain();
      lfoAGain.gain.value = 0.26;
      lfoA.connect(lfoAFreq); lfoAFreq.connect(filter.frequency);
      lfoA.connect(lfoAGain); lfoAGain.connect(waveGain.gain);

      const lfoB = ctx.createOscillator();
      lfoB.frequency.value = 0.157; // ~6.4s secondary lap
      const lfoBFreq = ctx.createGain();
      lfoBFreq.gain.value = 140;
      const lfoBGain = ctx.createGain();
      lfoBGain.gain.value = 0.14;
      lfoB.connect(lfoBFreq); lfoBFreq.connect(filter.frequency);
      lfoB.connect(lfoBGain); lfoBGain.connect(waveGain.gain);

      src.connect(filter);
      filter.connect(waveGain);
      waveGain.connect(levelGain);
      levelGain.connect(dest);

      const now = ctx.currentTime;
      src.start(now);
      lfoA.start(now);
      lfoB.start(now);

      return {
        setLevel: function (lv, tc) {
          smoothSet(levelGain.gain, clamp(lv, 0, 1) * 0.42, tc || 0.35);
        },
        stop: function () {
          [src, lfoA, lfoB].forEach(function (n) { try { n.stop(); n.disconnect(); } catch (_) {} });
          [filter, waveGain, levelGain, lfoAFreq, lfoAGain, lfoBFreq, lfoBGain].forEach(function (n) {
            try { n.disconnect(); } catch (_) {}
          });
        }
      };
    }

    // Gentle distant coastal seagull formant call
    function triggerSeagullCall(strength) {
      const ctx = getCtx();
      const dest = getFxBus();
      if (!ctx || !dest || muted) return;
      const now = ctx.currentTime + 0.04;
      const calls = rng() < 0.55 ? 2 : 1;
      for (let i = 0; i < calls; i++) {
        const t0 = now + i * rng.range(0.32, 0.48);
        const dur = rng.range(0.28, 0.44);
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        const baseF = rng.range(1280, 1620);
        osc.frequency.setValueAtTime(baseF * 0.88, t0);
        osc.frequency.exponentialRampToValueAtTime(baseF * 1.18, t0 + dur * 0.32);
        osc.frequency.exponentialRampToValueAtTime(baseF * 0.72, t0 + dur);

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = baseF * 1.05;
        bp.Q.value = 3.2;

        const g = ctx.createGain();
        const peak = 0.026 * clamp(strength || 0.7, 0.2, 1.2);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(peak, t0 + dur * 0.22);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

        osc.connect(bp);
        bp.connect(g);
        g.connect(dest);
        osc.start(t0);
        osc.stop(t0 + dur + 0.04);
        osc.onended = function () {
          try { osc.disconnect(); bp.disconnect(); g.disconnect(); } catch (_) {}
        };
      }
    }

    // ===== 校园自然声景：夏夜蝉鸣 / 海湾长风 / 夜虫低鸣 / 晨鸟初啼 / 滨海风铃与雾笛 =====
    // 全部纯 Web Audio 实时合成，层次清澈分明、与内置主旋律和谐共鸣。
    const AMBIENT_CAP = { cicada: 0.050, breeze: 0.090, cricket: 0.044, bird: 0.058 };
    const COASTAL_ACCENT_CHAPTERS = { prologue: 1, gate: 1, 'interlude-summer': 1, rooftop: 1 };
    let coastalAccentTimer = 0;
    // 各章节的四种环境声强度（0~1），与叙事气候呼应：秋蝉、夜操场虫鸣、冬日寂静、晨台鸟啼。
    const AMBIENT_CHAPTER = {
      prologue:           { cicada: 0.00, breeze: 0.30, cricket: 0.42, bird: 0.00 },
      gate:               { cicada: 0.10, breeze: 0.55, cricket: 0.00, bird: 0.00 },
      'interlude-autumn': { cicada: 0.52, breeze: 0.34, cricket: 0.20, bird: 0.00 },
      playground:         { cicada: 0.00, breeze: 0.26, cricket: 0.62, bird: 0.00 },
      'interlude-winter': { cicada: 0.00, breeze: 0.16, cricket: 0.00, bird: 0.00 },
      library:            { cicada: 0.00, breeze: 0.14, cricket: 0.26, bird: 0.00 },
      'interlude-summer': { cicada: 0.68, breeze: 0.40, cricket: 0.34, bird: 0.00 },
      rooftop:            { cicada: 0.10, breeze: 0.52, cricket: 0.00, bird: 0.70 }
    };
    let ambientCicada = null;
    let ambientBreeze = null;
    let ambientCricket = null;
    let birdTimer = 0;
    let currentChapterId = null;
    let ambientChapterTarget = { cicada: 0, breeze: 0, cricket: 0, bird: 0 };
    let ambientTouched = { cicada: false, breeze: false, cricket: false, bird: false };

    // 4 秒无缝粉噪循环缓冲，供蝉鸣/长风塑形
    function buildAmbientNoiseBuffer(ctx, seed) {
      const dur = 4;
      const len = Math.round(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      const r = makeRng(seed);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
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
      const fade = Math.round(ctx.sampleRate * 0.12);
      for (let i = 0; i < fade; i++) {
        const k = i / fade;
        d[i] = d[i] * k + d[len - fade + i] * (1 - k);
      }
      return buf;
    }

    // 夏夜蝉鸣：窄带高频噪声 + 29Hz 翅振颤音 + 0.13Hz 慢起伏
    function createCicadaController() {
      const ctx = getCtx(), dest = getFxBus();
      if (!ctx || !dest) return { setLevel: function () {}, stop: function () {} };
      const src = ctx.createBufferSource();
      src.buffer = buildAmbientNoiseBuffer(ctx, 881);
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 3900; bp.Q.value = 9;
      const am = ctx.createGain(); am.gain.value = 0.55;
      const amLfo = ctx.createOscillator(); amLfo.frequency.value = 29;
      const amDepth = ctx.createGain(); amDepth.gain.value = 0.42;
      amLfo.connect(amDepth); amDepth.connect(am.gain);
      const slow = ctx.createGain(); slow.gain.value = 0.6;
      const slowLfo = ctx.createOscillator(); slowLfo.frequency.value = 0.13;
      const slowDepth = ctx.createGain(); slowDepth.gain.value = 0.38;
      slowLfo.connect(slowDepth); slowDepth.connect(slow.gain);
      const level = ctx.createGain(); level.gain.value = 0;
      src.connect(bp); bp.connect(am); am.connect(slow); slow.connect(level); level.connect(dest);
      const now = ctx.currentTime;
      src.start(now); amLfo.start(now); slowLfo.start(now);
      return {
        setLevel: function (v, tc) { smoothSet(level.gain, clamp(v, 0, 1) * AMBIENT_CAP.cicada, tc || 0.9); },
        stop: function () {
          [src, amLfo, slowLfo].forEach(function (n) { try { n.stop(); n.disconnect(); } catch (_) {} });
          [bp, am, amDepth, slow, slowDepth, level].forEach(function (n) { try { n.disconnect(); } catch (_) {} });
        }
      };
    }

    // 海湾长风：带通粉噪 + 双慢 LFO 呼吸起伏，区别于低频拍岸浪声
    function createBreezeController() {
      const ctx = getCtx(), dest = getFxBus();
      if (!ctx || !dest) return { setLevel: function () {}, stop: function () {} };
      const src = ctx.createBufferSource();
      src.buffer = buildAmbientNoiseBuffer(ctx, 467);
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 720; bp.Q.value = 0.55;
      const swell = ctx.createGain(); swell.gain.value = 0.6;
      const lfoA = ctx.createOscillator(); lfoA.frequency.value = 0.077;
      const lfoAG = ctx.createGain(); lfoAG.gain.value = 0.3;
      lfoA.connect(lfoAG); lfoAG.connect(swell.gain);
      const lfoB = ctx.createOscillator(); lfoB.frequency.value = 0.119;
      const lfoBG = ctx.createGain(); lfoBG.gain.value = 0.18;
      lfoB.connect(lfoBG); lfoBG.connect(swell.gain);
      const level = ctx.createGain(); level.gain.value = 0;
      src.connect(bp); bp.connect(swell); swell.connect(level); level.connect(dest);
      const now = ctx.currentTime;
      src.start(now); lfoA.start(now); lfoB.start(now);
      return {
        setLevel: function (v, tc) { smoothSet(level.gain, clamp(v, 0, 1) * AMBIENT_CAP.breeze, tc || 0.9); },
        stop: function () {
          [src, lfoA, lfoB].forEach(function (n) { try { n.stop(); n.disconnect(); } catch (_) {} });
          [bp, swell, lfoAG, lfoBG, level].forEach(function (n) { try { n.disconnect(); } catch (_) {} });
        }
      };
    }

    // 夜虫低鸣：4.65kHz 载波 + 11Hz 脉冲串 + 慢分组（一阵一阵）
    function createCricketController() {
      const ctx = getCtx(), dest = getFxBus();
      if (!ctx || !dest) return { setLevel: function () {}, stop: function () {} };
      const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = 4650;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 4650; bp.Q.value = 4;
      const chirp = ctx.createGain(); chirp.gain.value = 0.5;
      const chirpLfo = ctx.createOscillator(); chirpLfo.type = 'square'; chirpLfo.frequency.value = 11;
      const chirpDepth = ctx.createGain(); chirpDepth.gain.value = 0.5;
      chirpLfo.connect(chirpDepth); chirpDepth.connect(chirp.gain);
      const group = ctx.createGain(); group.gain.value = 0.45;
      const groupLfo = ctx.createOscillator(); groupLfo.frequency.value = 0.09;
      const groupDepth = ctx.createGain(); groupDepth.gain.value = 0.42;
      groupLfo.connect(groupDepth); groupDepth.connect(group.gain);
      const level = ctx.createGain(); level.gain.value = 0;
      osc.connect(bp); bp.connect(chirp); chirp.connect(group); group.connect(level); level.connect(dest);
      const now = ctx.currentTime;
      osc.start(now); chirpLfo.start(now); groupLfo.start(now);
      return {
        setLevel: function (v, tc) { smoothSet(level.gain, clamp(v, 0, 1) * AMBIENT_CAP.cricket, tc || 0.9); },
        stop: function () {
          [osc, chirpLfo, groupLfo].forEach(function (n) { try { n.stop(); n.disconnect(); } catch (_) {} });
          [bp, chirp, chirpDepth, group, groupDepth, level].forEach(function (n) { try { n.disconnect(); } catch (_) {} });
        }
      };
    }

    // 晨鸟初啼：随机短促滑音，只在清晨章节造访（复用混音台 PRNG）
    function triggerBirdCall(strength) {
      const ctx = getCtx(), dest = getFxBus();
      if (!ctx || !dest || muted) return;
      const now = ctx.currentTime + 0.04;
      const notes = 2 + Math.floor(mixRng() * 3);
      for (let i = 0; i < notes; i++) {
        const t0 = now + i * mixRng.range(0.1, 0.18);
        const dur = mixRng.range(0.07, 0.14);
        const baseF = mixRng.range(2100, 3100);
        const osc = ctx.createOscillator(); osc.type = 'sine';
        osc.frequency.setValueAtTime(baseF * 0.9, t0);
        osc.frequency.exponentialRampToValueAtTime(baseF * 1.22, t0 + dur * 0.4);
        osc.frequency.exponentialRampToValueAtTime(baseF * 0.95, t0 + dur);
        const g = ctx.createGain();
        const peak = AMBIENT_CAP.bird * clamp(strength, 0.2, 1) * mixRng.range(0.7, 1);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(peak, t0 + dur * 0.25);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(g); g.connect(dest);
        osc.start(t0); osc.stop(t0 + dur + 0.03);
        osc.onended = function () { try { osc.disconnect(); g.disconnect(); } catch (_) {} };
      }
    }

    function scheduleBird() {
      clearTimeout(birdTimer); birdTimer = 0;
      const lv = ambientLevel('bird');
      if (lv < 0.12 || muted) return;
      const wait = (3.6 - 2.0 * lv) * (0.75 + mixRng() * 0.7);
      birdTimer = setTimeout(function () {
        if (ambientLevel('bird') >= 0.12) triggerBirdCall(ambientLevel('bird'));
        scheduleBird();
      }, wait * 1000);
    }

    // 取章节目标与用户推子的最大值：用户推过则以推子为准，推到 0 即静音
    function ambientLevel(name) {
      return ambientTouched[name] ? faders[name] : ambientChapterTarget[name];
    }

    function ensureAmbient() {
      if (!isAudioReady()) return false;
      if (!ambientCicada) ambientCicada = createCicadaController();
      if (!ambientBreeze) ambientBreeze = createBreezeController();
      if (!ambientCricket) ambientCricket = createCricketController();
      return true;
    }

    function scheduleCoastalAccent() {
      clearTimeout(coastalAccentTimer);
      coastalAccentTimer = 0;
      if (muted || !COASTAL_ACCENT_CHAPTERS[currentChapterId]) return;
      const wait = (13 + mixRng() * 11) * 1000;
      coastalAccentTimer = setTimeout(function () {
        if (!muted && COASTAL_ACCENT_CHAPTERS[currentChapterId]) {
          const r = mixRng();
          if (r < 0.42 && (currentChapterId === 'gate' || currentChapterId === 'rooftop')) {
            triggerSeagullCall(0.65);
          } else if (r < 0.78 && global.TideSFX && global.TideSFX.windChime) {
            global.TideSFX.windChime(2);
          } else if (global.TideSFX && global.TideSFX.foghorn) {
            global.TideSFX.foghorn(true);
          }
        }
        scheduleCoastalAccent();
      }, wait);
    }

    // 章节切换时应用四种环境声目标（推子未接管者随之淡入淡出）
    function applyChapterAmbient(id) {
      const m = AMBIENT_CHAPTER[id];
      if (!m) return;
      ambientChapterTarget = { cicada: m.cicada, breeze: m.breeze, cricket: m.cricket, bird: m.bird };
      if (ambientCicada) ambientCicada.setLevel(muted ? 0 : ambientLevel('cicada'), 1.3);
      if (ambientBreeze) ambientBreeze.setLevel(muted ? 0 : ambientLevel('breeze'), 1.3);
      if (ambientCricket) ambientCricket.setLevel(muted ? 0 : ambientLevel('cricket'), 1.3);
      if (ambientLevel('bird') >= 0.12) { if (!birdTimer) scheduleBird(); }
      else { clearTimeout(birdTimer); birdTimer = 0; }
      if (COASTAL_ACCENT_CHAPTERS[id] && !muted) {
        if (!coastalAccentTimer) scheduleCoastalAccent();
      } else {
        clearTimeout(coastalAccentTimer); coastalAccentTimer = 0;
      }
    }

    function initGraph() {
      const ctx = getCtx();
      const bus = getBgmBus();
      if (!ctx || !bus) return false;

      duckGain = ctx.createGain();
      duckGain.gain.value = BASE_BGM_GAIN;

      synthGain = ctx.createGain();
      synthGain.gain.value = 1.0;

      themeGain = ctx.createGain();
      themeGain.gain.value = 0.0001;

      warmFilter = ctx.createBiquadFilter();
      warmFilter.type = 'lowpass';
      warmFilter.frequency.value = 16000;
      warmFilter.Q.value = 0.55;

      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : musicVol / DEFAULT_VOL;

      // Stereo-ish soft delay exclusively for Lo-Fi Rhodes & melodies (keeps embedded MP3 crystal clear!)
      delayNode = ctx.createDelay(1.0);
      delayNode.delayTime.value = 0.375;
      delayFb = ctx.createGain();
      delayFb.gain.value = 0.28;
      delayWet = ctx.createGain();
      delayWet.gain.value = 0.22;
      const delayLp = ctx.createBiquadFilter();
      delayLp.type = 'lowpass';
      delayLp.frequency.value = 1800;

      // Signal chain:
      //   Lo-Fi Synth -> synthGain -> duckGain (+ synth delay -> duckGain)
      //   Embedded MP3 -> themeGain -> duckGain (clean, zero echo)
      //   duckGain -> warmFilter (vinyl fader) -> masterGain (mute/vol) -> bgmBus
      synthGain.connect(duckGain);
      synthGain.connect(delayNode);
      delayNode.connect(delayLp);
      delayLp.connect(delayFb);
      delayFb.connect(delayNode);
      delayLp.connect(delayWet);
      delayWet.connect(duckGain);

      themeGain.connect(duckGain);
      duckGain.connect(warmFilter);
      warmFilter.connect(masterGain);
      masterGain.connect(bus);

      // Short white noise buffer for brushed drums
      const nLen = Math.round(ctx.sampleRate * 0.25);
      noiseBuffer = ctx.createBuffer(1, nLen, ctx.sampleRate);
      const nd = noiseBuffer.getChannelData(0);
      for (let i = 0; i < nLen; i++) nd[i] = rng() * 2 - 1;

      // Subtle always-on coastal surf bed (volume adjusted per chapter & mixer)
      coastalSurf = createOceanSurfController();
      coastalSurf.setLevel(muted ? 0 : chapterSurfTarget, 0.8);

      // 校园自然声景控制器（蝉鸣/长风/夜虫，晨鸟按需触发）
      ensureAmbient();
      if (currentChapterId) applyChapterAmbient(currentChapterId);

      ready = true;
      return true;
    }

    // --- Lo-Fi Instrument Voices ---
    function playRhodesChord(notes, time, dur, vel) {
      const ctx = getCtx();
      if (!ctx || !duckGain) return;
      notes.forEach(function (midi, idx) {
        const t0 = time + idx * 0.022;
        const freq = midiToFreq(midi);
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        osc1.type = 'sine';
        osc2.type = 'triangle';
        // Slight warm tape detune
        const drift = (rng() - 0.5) * 3.5;
        osc1.frequency.setValueAtTime(freq, t0);
        osc1.detune.value = drift;
        osc2.frequency.setValueAtTime(freq * 2, t0);
        osc2.detune.value = -drift;

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1750 + climaxLevel * 900, t0);
        lp.frequency.exponentialRampToValueAtTime(620, t0 + dur);

        const g1 = ctx.createGain();
        const g2 = ctx.createGain();
        const v = (vel || 0.105) * (1 + climaxLevel * 0.25) / Math.sqrt(notes.length);
        g1.gain.setValueAtTime(0.0001, t0);
        g1.gain.linearRampToValueAtTime(v, t0 + 0.028);
        g1.gain.exponentialRampToValueAtTime(v * 0.42, t0 + dur * 0.55);
        g1.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

        g2.gain.setValueAtTime(0.0001, t0);
        g2.gain.linearRampToValueAtTime(v * 0.16, t0 + 0.015);
        g2.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(dur * 0.45, 0.65));

        osc1.connect(g1); g1.connect(lp);
        osc2.connect(g2); g2.connect(lp);
        lp.connect(synthGain);

        osc1.start(t0); osc2.start(t0);
        osc1.stop(t0 + dur + 0.06); osc2.stop(t0 + dur + 0.06);
        osc1.onended = function () {
          try { osc1.disconnect(); osc2.disconnect(); g1.disconnect(); g2.disconnect(); lp.disconnect(); } catch (_) {}
        };
      });
    }

    function playBass(midi, time, dur, vel) {
      const ctx = getCtx();
      if (!ctx || !duckGain) return;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToFreq(midi - 12), time);
      const g = ctx.createGain();
      const v = (vel || 0.18) * (1 + climaxLevel * 0.15);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(v, time + 0.03);
      g.gain.exponentialRampToValueAtTime(v * 0.6, time + dur * 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(g); g.connect(synthGain);
      osc.start(time); osc.stop(time + dur + 0.04);
      osc.onended = function () { try { osc.disconnect(); g.disconnect(); } catch (_) {} };
    }

    function playLeadNote(midi, time, dur, vel) {
      const ctx = getCtx();
      if (!ctx || !duckGain) return;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(midi), time);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2200, time);
      lp.frequency.exponentialRampToValueAtTime(750, time + dur);
      const g = ctx.createGain();
      const v = (vel || 0.068) * (1 + climaxLevel * 0.35);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(v, time + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(lp); lp.connect(g); g.connect(synthGain);
      osc.start(time); osc.stop(time + dur + 0.04);
      osc.onended = function () { try { osc.disconnect(); lp.disconnect(); g.disconnect(); } catch (_) {} };
    }

    function playKick(time, vel) {
      const ctx = getCtx();
      if (!ctx || !duckGain) return;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(108, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vel || 0.16, time + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);
      osc.connect(g); g.connect(synthGain);
      osc.start(time); osc.stop(time + 0.26);
      osc.onended = function () { try { osc.disconnect(); g.disconnect(); } catch (_) {} };
    }

    function playBrushSnare(time, vel) {
      const ctx = getCtx();
      if (!ctx || !duckGain || !noiseBuffer) return;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1850;
      bp.Q.value = 0.9;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vel || 0.055, time + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);
      src.connect(bp); bp.connect(g); g.connect(synthGain);
      src.start(time); src.stop(time + 0.18);
      src.onended = function () { try { src.disconnect(); bp.disconnect(); g.disconnect(); } catch (_) {} };
    }

    function playHiHat(time, vel) {
      const ctx = getCtx();
      if (!ctx || !duckGain || !noiseBuffer) return;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6500;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vel || 0.022, time + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);
      src.connect(hp); hp.connect(g); g.connect(synthGain);
      src.start(time); src.stop(time + 0.07);
      src.onended = function () { try { src.disconnect(); hp.disconnect(); g.disconnect(); } catch (_) {} };
    }

    function scheduleStep(track, step, bar, time) {
      const stepDur = (60 / track.bpm) / 2; // 8th note duration
      const chord = track.chords[bar % track.chords.length];
      const swing = (step % 2 === 1) ? stepDur * 0.14 : 0;
      const t = time + swing;

      // Chord on beat 1 & gentle re-articulation on beat 3.5 occasionally
      if (step === 0) {
        playRhodesChord(chord, t, stepDur * 7.6, 0.125);
        playBass(chord[0], t, stepDur * 4.2, 0.16);
      } else if (step === 5 && rng() < 0.45) {
        playRhodesChord(chord.slice(1), t, stepDur * 2.8, 0.065);
        playBass(chord[0] + (rng() < 0.5 ? 7 : 0), t, stepDur * 2.5, 0.11);
      }

      // Soft Lo-Fi drums
      if (track.drumDensity > 0) {
        if (step === 0 || (step === 5 && rng() < track.drumDensity * 0.7)) {
          playKick(t, 0.13 * track.drumDensity);
        }
        if ((step === 2 || step === 6) && rng() < track.drumDensity) {
          playBrushSnare(t, 0.045 * track.drumDensity);
        }
        if (rng() < track.drumDensity * 0.78) {
          playHiHat(t, (step % 2 === 0 ? 0.024 : 0.014) * track.drumDensity);
        }
      }

      // Expressive sparse pentatonic Lo-Fi melody
      if ((step === 2 || step === 3 || step === 4 || step === 6 || step === 7) && rng() < track.melodyRate) {
        const note = rng.pick(track.scale) + (climaxLevel > 0.4 && rng() < 0.35 ? 12 : 0);
        playLeadNote(note, t, stepDur * rng.range(2.2, 4.4), 0.052);
      }

      // Dawn shimmer pad note during climax swell
      if (climaxLevel > 0.25 && step === 0) {
        playLeadNote(chord[chord.length - 1] + 12, t + 0.06, stepDur * 7.2, 0.036 * climaxLevel);
      }
    }

    function tickSequencer() {
      const ctx = getCtx();
      if (!ctx || !currentTrackId || ctx.state !== 'running') return;
      const track = TRACK_MAP[currentTrackId];
      if (!track || track.isEmbedded) return;
      const stepDur = (60 / track.bpm) / 2;
      const lookahead = 0.24;
      if (nextStepTime < ctx.currentTime - 0.5) {
        nextStepTime = ctx.currentTime + 0.04;
      }
      while (nextStepTime < ctx.currentTime + lookahead) {
        scheduleStep(track, stepIndex, barIndex, nextStepTime);
        nextStepTime += stepDur;
        stepIndex++;
        if (stepIndex >= 8) {
          stepIndex = 0;
          barIndex++;
        }
      }
    }

    function base64ToArrayBuffer(b64) {
      const bin = atob(b64);
      const len = bin.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
      return bytes.buffer;
    }

    function startThemePlayback() {
      const ctx = getCtx();
      if (!ctx || !themeBuffer || !themeGain) return;
      clearTimeout(themeStopTimer);
      themeStopTimer = 0;
      if (themeSource) {
        smoothSet(themeGain.gain, THEME_BASE_GAIN, 0.35);
        return;
      }
      const src = ctx.createBufferSource();
      src.buffer = themeBuffer;
      src.loop = true;
      src.connect(themeGain);
      const now = ctx.currentTime;
      themeGain.gain.cancelScheduledValues(now);
      themeGain.gain.setValueAtTime(0.0001, now);
      themeGain.gain.linearRampToValueAtTime(THEME_BASE_GAIN, now + 0.85);
      src.start(now);
      themeSource = src;
    }

    function stopThemePlayback() {
      themeWantPlay = false;
      if (!themeSource || !themeGain) return;
      smoothSet(themeGain.gain, 0.0001, 0.14);
      const dying = themeSource;
      themeSource = null;
      clearTimeout(themeStopTimer);
      themeStopTimer = setTimeout(function () {
        try { dying.stop(); dying.disconnect(); } catch (_) {}
      }, 520);
    }

    function ensureThemeBuffer() {
      const b64 = global.TIDE_EMBEDDED_BGM_B64;
      const ctx = getCtx();
      if (!b64 || !ctx || themeBuffer || themeDecoding) return;
      themeDecoding = true;
      try {
        const ab = base64ToArrayBuffer(b64);
        ctx.decodeAudioData(ab, function (decoded) {
          themeBuffer = decoded;
          themeDecoding = false;
          if (themeWantPlay && currentTrackId === 'theme') {
            startThemePlayback();
          }
        }, function () {
          themeDecoding = false;
        });
      } catch (_) {
        themeDecoding = false;
      }
    }

    function stopSequencer() {
      if (seqTimer) {
        clearInterval(seqTimer);
        seqTimer = 0;
      }
    }

    function startSequencer() {
      if (seqTimer) return;
      const ctx = getCtx();
      if (ctx) nextStepTime = ctx.currentTime + 0.06;
      seqTimer = setInterval(tickSequencer, 85);
    }

    function playTrack(id, opts) {
      const tr = TRACK_MAP[id];
      if (!tr) return;
      if (!ready) {
        pendingTrackId = id;
        return;
      }
      const changed = currentTrackId !== id;
      currentTrackId = id;
      if (tr.isEmbedded) {
        stopSequencer();
        themeWantPlay = true;
        if (themeBuffer) startThemePlayback();
        else ensureThemeBuffer();
      } else {
        stopThemePlayback();
        if (changed || (opts && opts.at !== undefined)) {
          stepIndex = 0;
          if (opts && opts.at !== undefined) barIndex = 2;
          const ctx = getCtx();
          if (ctx) nextStepTime = ctx.currentTime + 0.08;
        }
        startSequencer();
      }
      if (!tr.isEmbedded) {
        chapterSurfTarget = tr.surfDefault || 0.12;
      }
      if (coastalSurf && !mixerOpenState && faders.wind < 0.02) {
        coastalSurf.setLevel(muted ? 0 : chapterSurfTarget, 0.8);
      }
    }

    function preloadTrack() { /* Pure Web Audio synthesis: zero network preload needed */ }

    function setDuck(on) {
      ducked = !!on;
      if (duckGain) smoothSet(duckGain.gain, BASE_BGM_GAIN * (ducked ? DUCK_RATIO : 1), 0.35);
    }

    function updateMasterGain() {
      if (masterGain) smoothSet(masterGain.gain, muted ? 0 : musicVol / DEFAULT_VOL, 0.14);
      if (coastalSurf) {
        const surfLv = Math.max(chapterSurfTarget, faders.wind * 0.95);
        coastalSurf.setLevel(muted ? 0 : surfLv, 0.25);
      }
      if (ambientCicada) ambientCicada.setLevel(muted ? 0 : ambientLevel('cicada'), 0.25);
      if (ambientBreeze) ambientBreeze.setLevel(muted ? 0 : ambientLevel('breeze'), 0.25);
      if (ambientCricket) ambientCricket.setLevel(muted ? 0 : ambientLevel('cricket'), 0.25);
      if (muted) {
        clearTimeout(birdTimer); birdTimer = 0;
        clearTimeout(coastalAccentTimer); coastalAccentTimer = 0;
      } else {
        if (ambientLevel('bird') >= 0.12 && !birdTimer) scheduleBird();
        if (COASTAL_ACCENT_CHAPTERS[currentChapterId] && !coastalAccentTimer) scheduleCoastalAccent();
      }
      if (global.TideSFX && global.TideSFX.setMuted) global.TideSFX.setMuted(muted);
    }

    function setMuted(flag) {
      muted = !!flag;
      try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (_) {}
      updateMasterGain();
      const btn = document.getElementById('muteBtn');
      if (btn) btn.classList.toggle('off', muted);
    }

    function setMusicVol(v) {
      musicVol = clamp(+v || 0, 0, 1);
      updateMasterGain();
    }

    function getMusicVol() { return musicVol; }

    function setWarmFilter(freq) {
      if (warmFilter) smoothSet(warmFilter.frequency, clamp(freq, 260, 20000), 0.08);
    }

    function swellToClimax() {
      climaxLevel = 1.0;
      const ctx = getCtx();
      if (ctx && currentTrackId) {
        const track = TRACK_MAP[currentTrackId];
        if (track && track.isEmbedded) {
          if (themeGain) {
            smoothSet(themeGain.gain, THEME_BASE_GAIN * 1.18, 0.5);
            setTimeout(function () {
              if (themeGain && themeWantPlay) smoothSet(themeGain.gain, THEME_BASE_GAIN, 1.2);
            }, 6500);
          }
          triggerSeagullCall(0.75);
        } else if (track) {
          playRhodesChord([48, 55, 60, 64, 67, 71, 74], ctx.currentTime + 0.12, 4.2, 0.18);
          triggerSeagullCall(0.85);
        }
      }
      setTimeout(function () { climaxLevel = 0.45; }, 8500);
    }

    function getCurrentTrack() { return currentTrackId; }

    function setMode(nextMode) {
      if (nextMode !== mode) {
        mode = nextMode;
        if (mode === 'chapter') {
          queueMicrotask(function () {
            if (mode === 'chapter' && chapterTrackId) playTrack(chapterTrackId);
          });
        }
      }
    }

    function unlockAndStart() {
      const ctx = getCtx();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();
      if (global.TideSFX && global.TideSFX.unlock) {
        global.TideSFX.unlock();
        global.TideSFX.setMuted(muted);
      }
      if (!ready && initGraph()) {
        if (HAS_EMBEDDED_BGM) ensureThemeBuffer();
        const t = pendingTrackId || (HAS_EMBEDDED_BGM ? 'theme' : null);
        pendingTrackId = null;
        if (t) playTrack(t);
      }
    }

    // Bind director beat changes & mute button
    window.addEventListener('director:beat', function (e) {
      const d = e.detail || {};
      if (!d.beat || !d.chapter) return;
      setDuck(d.beat.gate !== 'auto' && d.beat.gate !== 'end');
      if (CHAPTER_SURF[d.chapter.id] !== undefined) {
        chapterSurfTarget = CHAPTER_SURF[d.chapter.id];
        if (coastalSurf && !mixerOpenState && faders.wind < 0.02) {
          coastalSurf.setLevel(muted ? 0 : chapterSurfTarget, 0.8);
        }
      }
      // 记录章节并应用自然声景（推子未接管者随之淡入淡出）
      if (currentChapterId !== d.chapter.id) {
        currentChapterId = d.chapter.id;
        applyChapterAmbient(currentChapterId);
      }
      const tid = CHAPTER_TO_TRACK[d.chapter.id];
      if (tid) {
        chapterTrackId = tid;
        if (mode === 'chapter') playTrack(tid);
      }
    });

    const muteBtn = document.getElementById('muteBtn');
    if (muteBtn) {
      muteBtn.classList.toggle('off', muted);
      muteBtn.addEventListener('click', function () { setMuted(!muted); });
    }

    // --- 滨海毕业混音台 UI (#mixer) ---
    const mixRng = makeRng(198);
    const CHIME_NOTES = [72, 74, 76, 79, 81, 84];
    let mixerEl = null;
    let mixerOpenState = false;
    let mixerAvail = false;
    let mixerActive = false;
    let rainCtrl = null;
    let vinylCtrl = null;
    let windCtrl = null;
    let chimeTimer = 0;
    let gullTimer = 0;
    let medleyTimer = 0;
    let medleyState = null;
    const medleyIds = [];
    const faders = { rain: 0, warm: 0, wind: 0, cicada: 0, breeze: 0, cricket: 0, bird: 0 };

    const MIXER_CSS = [
      '#mixer{position:fixed;left:50%;bottom:0;z-index:8;width:min(980px,100vw);max-height:42vh;overflow:auto;color:#fff;',
      'padding:14px 18px calc(12px + env(safe-area-inset-bottom));border-radius:18px 18px 0 0;',
      'background:linear-gradient(180deg,rgba(15,28,54,.82),rgba(9,18,36,.9));backdrop-filter:blur(14px) saturate(1.3);-webkit-backdrop-filter:blur(14px) saturate(1.3);',
      'border:1px solid rgba(255,226,168,.26);border-bottom:none;box-shadow:0 -16px 48px rgba(2,8,22,.48),inset 0 1px 0 rgba(255,248,228,.18);',
      'transform:translate(-50%,105%);visibility:hidden;transition:transform .5s cubic-bezier(.2,.8,.2,1),visibility 0s .5s;touch-action:auto}',
      '#mixer.open{transform:translate(-50%,0);visibility:visible;transition:transform .5s cubic-bezier(.2,.8,.2,1)}',
      '#mixer .mx-head{display:flex;align-items:center;gap:12px;margin-bottom:10px}',
      '#mixer .mx-head b{font-weight:500;letter-spacing:.24em;font-size:15px}',
      '#mixer .mx-head small{opacity:.68;font-size:12px;letter-spacing:.08em}',
      '#mixer .mx-medley{margin-left:auto;font:inherit;font-size:13px;letter-spacing:.16em;padding:6px 14px;border-radius:999px;cursor:pointer;',
      'color:#152238;background:#ffd98a;border:none;opacity:0;pointer-events:none;transition:opacity .3s}',
      '#mixer .mx-medley.show{opacity:1;pointer-events:auto}',
      '#mixer .mx-sfx{font:inherit;font-size:12px;letter-spacing:.12em;padding:5px 12px;border-radius:999px;cursor:pointer;',
      'color:#ffe6b4;background:rgba(255,217,138,.14);border:1px solid rgba(255,217,138,.42);transition:all .2s}',
      '#mixer .mx-sfx.off{color:rgba(255,255,255,.55);background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.18)}',
      '#mixer .mx-x{font:inherit;font-size:18px;line-height:1;width:30px;height:30px;border-radius:50%;cursor:pointer;color:#fff;',
      'background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);flex:none}',
      '#mixer .mx-cards{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(158px,1fr);gap:8px;overflow-x:auto;padding-bottom:2px}',
      '#mixer .mx-card{position:relative;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(180,220,245,.16);transition:background .3s,border-color .3s}',
      '#mixer .mx-card.on{background:rgba(255,217,138,.15);border-color:rgba(255,217,138,.78)}',
      '#mixer .mx-play{display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;column-gap:10px;align-items:center;width:100%;',
      'font:inherit;color:inherit;text-align:left;background:none;border:none;padding:10px 36px 10px 10px;cursor:pointer}',
      '#mixer .mx-stamp{grid-row:1/3;width:34px;height:34px;border-radius:50%;border:1.6px solid #ff9a9e;color:#ff9a9e;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:700;transform:rotate(-8deg)}',
      '#mixer .mx-t{font-size:14px;letter-spacing:.05em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '#mixer .mx-t small{font-size:11px;opacity:.65;margin-left:5px}',
      '#mixer .mx-meta{font-size:11px;opacity:.58;letter-spacing:.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '#mixer .mx-eq{position:absolute;right:10px;bottom:10px;display:none;gap:2px;align-items:flex-end;height:12px}',
      '#mixer .mx-card.on .mx-eq{display:flex}',
      '#mixer .mx-eq i{width:3px;background:#ffd98a;border-radius:1px;animation:mxEq 1s ease-in-out infinite}',
      '#mixer .mx-eq i:nth-child(2){animation-delay:-.35s}#mixer .mx-eq i:nth-child(3){animation-delay:-.7s}',
      '@keyframes mxEq{0%,100%{height:3px}50%{height:12px}}',
      '#mixer .mx-add{position:absolute;top:6px;right:6px;width:22px;height:22px;border-radius:50%;padding:0;font:inherit;font-size:13px;line-height:1;cursor:pointer;',
      'color:#fff;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.3)}',
      '#mixer .mx-add.on{background:#ffd98a;color:#152238;border-color:#ffd98a;font-weight:700}',
      '#mixer .mx-faders{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px 18px;margin-top:12px}',
      '#mixer .mx-f{display:flex;flex-direction:column;gap:4px;font-size:12px;letter-spacing:.12em;opacity:.92}',
      '#mixer input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:26px;background:transparent;margin:0;cursor:pointer;touch-action:none}',
      '#mixer input[type=range]::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:linear-gradient(90deg,#ffd98a var(--v,0%),rgba(255,255,255,.18) var(--v,0%))}',
      '#mixer input[type=range]::-moz-range-track{height:4px;border-radius:2px;background:rgba(255,255,255,.18)}',
      '#mixer input[type=range]::-moz-range-progress{height:4px;border-radius:2px;background:#ffd98a}',
      '#mixer input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;margin-top:-8px;border-radius:50%;background:#f6eedb;border:2px solid #152238;box-shadow:0 2px 8px rgba(0,0,0,.4)}',
      '#mixer input[type=range]::-moz-range-thumb{width:18px;height:18px;border-radius:50%;background:#f6eedb;border:2px solid #152238}',
      '@media (max-width:640px){#mixer .mx-faders{grid-template-columns:repeat(2,minmax(0,1fr))}#mixer .mx-head small{display:none}}'
    ].join('');

    function fillVinylCrackle(buf, sr) {
      for (let i = 0; i < buf.length; i++) buf[i] = (mixRng() * 2 - 1) * 0.012;
      const pops = Math.floor((buf.length / sr) * 14);
      for (let i = 0; i < pops; i++) {
        const len = 40 + Math.floor(mixRng() * 160);
        const pos = Math.floor(mixRng() * (buf.length - len - 1));
        const amp = (0.25 + mixRng() * 0.75) * (mixRng() < 0.5 ? -1 : 1) * (mixRng() < 0.12 ? 1 : 0.45);
        for (let k = 0; k < len; k++) buf[pos + k] += amp * Math.exp(-k / (len * 0.18)) * (k % 2 ? -0.6 : 1);
      }
    }

    function ensureFxNodes() {
      if (!isAudioReady()) return false;
      if (!rainCtrl) rainCtrl = createRainEngine({ level: 0 });
      if (!vinylCtrl) vinylCtrl = createNoiseLoop({ filterFreq: 5200, type: 'lowpass', gain: 0, fill: fillVinylCrackle });
      if (!windCtrl) windCtrl = createNoiseLoop({ filterFreq: 480, type: 'lowpass', gain: 0 });
      return true;
    }

    function scheduleChime() {
      clearTimeout(chimeTimer);
      chimeTimer = 0;
      if (faders.wind < 0.04) return;
      const wait = (4.2 - 2.8 * faders.wind) * (0.75 + mixRng() * 0.5);
      chimeTimer = setTimeout(function () {
        const note = mixRng.pick(CHIME_NOTES);
        const vel = mixRng.range(0.03, 0.058);
        playTone(note, { vel: vel, dur: 2.5 });
        playTone(note + 12, { vel: vel * 0.25, dur: 1.2, at: 0.01 });
        scheduleChime();
      }, wait * 1000);
    }

    function scheduleGull() {
      clearTimeout(gullTimer);
      gullTimer = 0;
      if (faders.wind < 0.15) return;
      const wait = (11 - 5.5 * faders.wind) * (0.7 + mixRng() * 0.6);
      gullTimer = setTimeout(function () {
        if (faders.wind >= 0.15) triggerSeagullCall(faders.wind);
        scheduleGull();
      }, wait * 1000);
    }

    function updateMixerUI() {
      if (!mixerEl) return;
      const cur = getCurrentTrack();
      mixerEl.querySelectorAll('.mx-card').forEach(function (card) {
        const id = card.dataset.id;
        card.classList.toggle('on', id === cur);
        const addBtn = card.querySelector('.mx-add');
        const idx = medleyIds.indexOf(id);
        addBtn.classList.toggle('on', idx >= 0);
        addBtn.textContent = idx >= 0 ? String(idx + 1) : '＋';
        addBtn.setAttribute('aria-label', idx >= 0 ? '移出串烧（第 ' + (idx + 1) + ' 首）' : '加入串烧');
      });
      const mBtn = mixerEl.querySelector('.mx-medley');
      mBtn.classList.toggle('show', medleyIds.length >= 2 || !!medleyState);
      mBtn.textContent = medleyState ? '滨海串烧 ■' : '滨海串烧 ▶';
      const sBtn = mixerEl.querySelector('.mx-sfx');
      if (sBtn && global.TideSFX && global.TideSFX.isEnabled) {
        const on = global.TideSFX.isEnabled();
        sBtn.classList.toggle('off', !on);
        sBtn.textContent = on ? '场景音效 · 开' : '场景音效 · 关';
      }
    }

    function takeOverMixer() {
      if (!mixerActive) {
        mixerActive = true;
        setMode('mixer');
      }
    }

    function stopMedley() {
      clearTimeout(medleyTimer);
      medleyTimer = 0;
      medleyState = null;
    }

    function stepMedley() {
      if (!medleyState) return;
      const ids = medleyIds.length >= 2 ? medleyIds.slice() : medleyState.ids;
      medleyState.ids = ids;
      medleyState.k = (medleyState.k + 1) % ids.length;
      const tr = TRACK_MAP[ids[medleyState.k]];
      playTrack(tr.id, { at: 1 });
      medleyTimer = setTimeout(stepMedley, (1920 / tr.bpm) * 1000);
      updateMixerUI();
    }

    function startMedley() {
      takeOverMixer();
      stopMedley();
      medleyState = { ids: medleyIds.slice(), k: -1 };
      stepMedley();
    }

    function setFader(name, val) {
      val = clamp(+val || 0, 0, 1);
      if (name === 'music') {
        setMusicVol(val);
        return;
      }
      faders[name] = val;
      window.dispatchEvent(new CustomEvent('mixer:fader', { detail: Object.assign({}, faders) }));
      if (val > 0) takeOverMixer();
      // 校园自然声景推子：一旦触碰即接管该声源，推到 0 即静音
      if (name === 'cicada' || name === 'breeze' || name === 'cricket' || name === 'bird') {
        ambientTouched[name] = true;
        ensureAmbient();
        if (name === 'cicada' && ambientCicada) ambientCicada.setLevel(muted ? 0 : val, 0.25);
        if (name === 'breeze' && ambientBreeze) ambientBreeze.setLevel(muted ? 0 : val, 0.25);
        if (name === 'cricket' && ambientCricket) ambientCricket.setLevel(muted ? 0 : val, 0.25);
        if (name === 'bird') {
          if (val >= 0.12 && !muted && !birdTimer) scheduleBird();
          else if (val < 0.12) { clearTimeout(birdTimer); birdTimer = 0; }
        }
        return;
      }
      if (ensureFxNodes()) {
        if (name === 'rain') rainCtrl.setLevel(val);
        if (name === 'warm') {
          setWarmFilter(16000 * Math.pow(800 / 16000, val));
          vinylCtrl.setGain(val * 0.12);
        }
        if (name === 'wind') {
          windCtrl.setGain(val * 0.10);
          if (coastalSurf) coastalSurf.setLevel(muted ? 0 : Math.max(chapterSurfTarget, val * 0.95), 0.25);
          if (!chimeTimer && val >= 0.04) scheduleChime();
          if (!gullTimer && val >= 0.15) scheduleGull();
        }
      }
    }

    function syncRangeVisual(el) {
      el.style.setProperty('--v', Math.round(el.value * 100) + '%');
    }

    function openMixer() {
      if (!mixerEl || !mixerAvail || mixerOpenState) return;
      mixerOpenState = true;
      takeOverMixer();
      mixerEl.querySelector('[data-f="music"]').value = getMusicVol();
      // 自然声推子显示当前章节生效值（仅视觉，未触碰者仍随章节自动调度）
      ['cicada', 'breeze', 'cricket', 'bird'].forEach(function (k) {
        const inp = mixerEl.querySelector('[data-f="' + k + '"]');
        if (inp) inp.value = ambientLevel(k);
      });
      mixerEl.querySelectorAll('input[type=range]').forEach(syncRangeVisual);
      updateMixerUI();
      mixerEl.classList.add('open');
      document.body.classList.add('mix-open');
      if (global.TideSFX && global.TideSFX.panelOpen) global.TideSFX.panelOpen();
      window.dispatchEvent(new CustomEvent('mixer:toggle', { detail: { open: true } }));
    }

    function closeMixer() {
      if (!mixerEl || !mixerOpenState) return;
      mixerOpenState = false;
      mixerEl.classList.remove('open');
      document.body.classList.remove('mix-open');
      if (global.TideSFX && global.TideSFX.panelClose) global.TideSFX.panelClose();
      window.dispatchEvent(new CustomEvent('mixer:toggle', { detail: { open: false } }));
    }

    function toggleMixer() {
      mixerOpenState ? closeMixer() : openMixer();
    }

    function isMixerOpen() { return mixerOpenState; }

    function resetMixer() {
      closeMixer();
      stopMedley();
      clearTimeout(chimeTimer); chimeTimer = 0;
      clearTimeout(gullTimer); gullTimer = 0;
      clearTimeout(birdTimer); birdTimer = 0;
      [rainCtrl, vinylCtrl, windCtrl].forEach(function (c) { if (c) c.stop(); });
      rainCtrl = vinylCtrl = windCtrl = null;
      faders.rain = faders.warm = faders.wind = faders.cicada = faders.breeze = faders.cricket = faders.bird = 0;
      ambientTouched = { cicada: false, breeze: false, cricket: false, bird: false };
      // 自然声控制器常驻，重置后交还章节自动调度
      if (ambientCicada) ambientCicada.setLevel(muted ? 0 : ambientChapterTarget.cicada, 0.4);
      if (ambientBreeze) ambientBreeze.setLevel(muted ? 0 : ambientChapterTarget.breeze, 0.4);
      if (ambientCricket) ambientCricket.setLevel(muted ? 0 : ambientChapterTarget.cricket, 0.4);
      climaxLevel = 0;
      window.dispatchEvent(new CustomEvent('mixer:fader', { detail: Object.assign({}, faders) }));
      medleyIds.length = 0;
      if (mixerEl) {
        mixerEl.querySelectorAll('input[data-f]:not([data-f="music"])').forEach(function (inp) {
          inp.value = 0;
          syncRangeVisual(inp);
        });
      }
      if (coastalSurf) coastalSurf.setLevel(muted ? 0 : chapterSurfTarget, 0.4);
      if (mixerActive) {
        setWarmFilter(16000);
        mixerActive = false;
        setMode('chapter');
      }
    }

    function mountMixerUI() {
      const style = document.createElement('style');
      style.textContent = MIXER_CSS;
      document.head.appendChild(style);

      mixerEl = document.createElement('div');
      mixerEl.id = 'mixer';
      mixerEl.setAttribute('role', 'dialog');
      mixerEl.setAttribute('aria-label', '滨海毕业混音台');
      mixerEl.innerHTML =
        '<div class="mx-head"><b>滨海毕业混音台</b><small>内置主题原声 + 5 首离线 Lo-Fi · 点曲切歌，＋ 选 2–3 首串烧</small>' +
        '<button class="mx-medley">滨海串烧 ▶</button><button class="mx-sfx" type="button">场景音效 · 开</button><button class="mx-x" aria-label="收起">×</button></div>' +
        '<div class="mx-cards">' +
        TRACKS.map(function (t) {
          const parts = t.title.split(' · ');
          return '<div class="mx-card" data-id="' + t.id + '">' +
            '<button class="mx-play" data-play="' + t.id + '">' +
            '<span class="mx-stamp">' + t.mark + '</span>' +
            '<span class="mx-t">' + parts[1] + '<small>' + parts[0] + '</small></span>' +
            '<span class="mx-meta">' + (t.isEmbedded ? '内置主题曲 · 无缝循环' : (t.bpm + ' BPM · ' + t.key)) + '</span></button>' +
            '<button class="mx-add" data-add="' + t.id + '">＋</button>' +
            '<span class="mx-eq"><i></i><i></i><i></i></span></div>';
        }).join('') +
        '</div><div class="mx-faders">' +
        [['rain', '海雾 · 雨幕'], ['warm', '暖音 · 黑胶'], ['wind', '潮汐 · 海鸥'], ['music', '主音乐量'],
         ['cicada', '夏夜 · 蝉鸣'], ['breeze', '海湾 · 长风'], ['cricket', '夜虫 · 低鸣'], ['bird', '晨鸟 · 初啼']].map(function (pair) {
          return '<label class="mx-f"><span>' + pair[1] + '</span>' +
            '<input type="range" min="0" max="1" step="0.01" value="' + (pair[0] === 'music' ? DEFAULT_VOL : 0) + '" data-f="' + pair[0] + '"></label>';
        }).join('') + '</div>';

      document.body.appendChild(mixerEl);

      ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'keyup'].forEach(function (ev) {
        mixerEl.addEventListener(ev, function (e) { e.stopPropagation(); });
      });
      mixerEl.addEventListener('keydown', function (e) {
        e.stopPropagation();
        if (e.key === 'Escape') closeMixer();
      });
      mixerEl.addEventListener('input', function (e) {
        const key = e.target && e.target.dataset ? e.target.dataset.f : null;
        if (key) {
          syncRangeVisual(e.target);
          setFader(key, e.target.value);
        }
      });
      mixerEl.addEventListener('click', function (e) {
        const btn = e.target.closest('button');
        if (!btn) return;
        if (btn.classList.contains('mx-x')) { closeMixer(); return; }
        if (btn.classList.contains('mx-sfx')) {
          if (global.TideSFX && global.TideSFX.setEnabled) {
            const next = !global.TideSFX.isEnabled();
            global.TideSFX.setEnabled(next);
            if (next && global.TideSFX.windChime) global.TideSFX.windChime(2);
          }
          updateMixerUI();
          return;
        }
        if (btn.classList.contains('mx-medley')) {
          if (medleyState) { stopMedley(); updateMixerUI(); }
          else if (medleyIds.length >= 2) startMedley();
          return;
        }
        if (btn.dataset.add) {
          const id = btn.dataset.add;
          const idx = medleyIds.indexOf(id);
          if (idx >= 0) medleyIds.splice(idx, 1);
          else if (medleyIds.length < 3) medleyIds.push(id);
          if (medleyState && medleyIds.length < 2) stopMedley();
          updateMixerUI();
          return;
        }
        if (btn.dataset.play) {
          takeOverMixer();
          stopMedley();
          playTrack(btn.dataset.play);
          updateMixerUI();
        }
      });
      window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && mixerOpenState) closeMixer();
      });
      window.addEventListener('director:beat', function (e) {
        const d = e.detail || {};
        if (d.chapter && d.chapter.id === 'rooftop' && d.beat && d.beat.localIndex >= 5) {
          mixerAvail = true;
        } else if (mixerAvail || mixerActive) {
          mixerAvail = false;
          resetMixer();
        } else {
          mixerAvail = false;
        }
        document.body.classList.toggle('mix-avail', mixerAvail);
      });
    }

    return {
      unlockAndStart: unlockAndStart,
      playTrack: playTrack,
      preloadTrack: preloadTrack,
      setDuck: setDuck,
      setMuted: setMuted,
      setMusicVol: setMusicVol,
      getMusicVol: getMusicVol,
      setWarmFilter: setWarmFilter,
      swellToClimax: swellToClimax,
      getCurrentTrack: getCurrentTrack,
      setMode: setMode,
      mountMixerUI: mountMixerUI,
      toggleMixer: toggleMixer,
      openMixer: openMixer,
      closeMixer: closeMixer,
      isMixerOpen: isMixerOpen,
      resetMixer: resetMixer,
      triggerSeagullCall: triggerSeagullCall
    };
  };
})(window);
