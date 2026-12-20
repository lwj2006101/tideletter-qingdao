/**
 * 潮汐来信 · TideLetter
 * 无后端 URL Hash 传信协议 (#p=1.<base64url>) 与终章海空飘信浮层 (src/ui/sky-notes-share.js)
 * 特性：
 *  - 纯前端紧凑二进制编码 + 8 位校验和，零后端接力传信（严格 textContent 防 XSS）
 *  - 兼容 http(s):// 与 file:// 本地双击浏览
 *  - 集成 10 条原创青岛山海校园种子寄语，支持「看大家的信 / 静静看海 / 校园档案 / 复制传信链接 / 滨海混音台 / 再看一遍」
 */
(function (global) {
  'use strict';

  const OWN_KEY = 'tideletter.notes.v1';
  const RECV_KEY = 'tideletter.received.v1';
  const MAX_TEXT_CHARS = 40;
  const MAX_NAME_CHARS = 10;
  const MAX_TEXT_BYTES = 120;
  const MAX_NAME_BYTES = 30;
  const FADE_MS = 1500;
  const HOLD_MS = 7000;
  const PIN_MS = 4500;
  const SPAWN_MS = 3600;
  const MAX_ACTIVE = 3;

  const SLOTS_LAND = [[3, 22], [36, 30], [69, 20], [6, 58], [39, 64], [71, 56]];
  const SLOTS_PORT = [[4, 20], [50, 26], [4, 44], [50, 50], [4, 66], [50, 72]];

  const encoder = new TextEncoder();

  function makeRng(seed) {
    let n = seed | 0;
    return function () {
      n = (n + 1831565813) | 0;
      let t = Math.imul(n ^ (n >>> 15), 1 | n);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function validNote(o) {
    return o && typeof o.t === 'string' && o.t.trim() && (o.n == null || typeof o.n === 'string');
  }

  function cleanText(s, maxLen) {
    return Array.from(String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').trim())
      .slice(0, maxLen).join('').trim();
  }

  function trimBytes(s, maxB) {
    const chars = Array.from(s);
    while (chars.length && encoder.encode(chars.join('')).length > maxB) chars.pop();
    return chars.join('');
  }

  function loadList(key) {
    try {
      const arr = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(arr) ? arr.filter(validNote) : [];
    } catch (_) {
      return [];
    }
  }

  function saveList(key, arr) {
    try { localStorage.setItem(key, JSON.stringify(arr)); } catch (_) {}
  }

  function encodeRelay(notes) {
    const list = notes.filter(validNote).slice(0, 3);
    const bytes = [1, list.length];
    list.forEach(function (item) {
      const tb = encoder.encode(trimBytes(cleanText(item.t, MAX_TEXT_CHARS), MAX_TEXT_BYTES));
      const nb = encoder.encode(trimBytes(cleanText(item.n, MAX_NAME_CHARS), MAX_NAME_BYTES));
      bytes.push(tb.length);
      for (let i = 0; i < tb.length; i++) bytes.push(tb[i]);
      bytes.push(nb.length);
      for (let i = 0; i < nb.length; i++) bytes.push(nb[i]);
    });
    const sum = bytes.reduce(function (a, b) { return a + b; }, 0) & 255;
    bytes.push(sum);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return '1.' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeRelay(raw) {
    try {
      const m = /^1\.([A-Za-z0-9_-]{4,700})$/.exec(String(raw || ''));
      if (!m) return null;
      let b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      const bin = atob(b64);
      const len = bin.length;
      if (len < 4 || len > 512) return null;
      const arr = new Uint8Array(len);
      for (let i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
      let sum = 0;
      for (let i = 0; i < len - 1; i++) sum += arr[i];
      if ((sum & 255) !== arr[len - 1] || arr[0] !== 1 || arr[1] < 1 || arr[1] > 3) return null;
      const dec = new TextDecoder('utf-8', { fatal: true });
      let ptr = 2;
      const readStr = function (maxB) {
        if (ptr >= len - 1) throw new Error('eof');
        const n = arr[ptr++];
        if (n > maxB || ptr + n > len - 1) throw new Error('len');
        const out = dec.decode(arr.subarray(ptr, ptr + n));
        ptr += n;
        return out;
      };
      const out = [];
      for (let i = 0; i < arr[1]; i++) {
        const t = cleanText(readStr(MAX_TEXT_BYTES), MAX_TEXT_CHARS);
        const n = cleanText(readStr(MAX_NAME_BYTES), MAX_NAME_CHARS);
        if (!t) return null;
        out.push({ t: t, n: n });
      }
      return ptr === len - 1 ? out : null;
    } catch (_) {
      return null;
    }
  }

  function noteKey(o) { return o.t + ' ' + (o.n || ''); }

  function parseIncomingHash() {
    const m = /^#p=(.+)$/.exec(location.hash || '');
    if (!m) return null;
    const notes = decodeRelay(m[1]);
    if (!notes) return null;
    const seen = new Set(notes.map(noteKey));
    const merged = notes.concat(loadList(RECV_KEY).filter(function (x) { return !seen.has(noteKey(x)); })).slice(0, 30);
    saveList(RECV_KEY, merged);
    return notes[0];
  }

  const SKY_CSS = [
    '#sky{position:fixed;left:0;right:0;top:var(--bar);height:calc(55vh - var(--bar));z-index:5;pointer-events:none;transition:height .6s cubic-bezier(.2,.8,.2,1)}',
    'body.mix-open #sky{height:calc(45vh - var(--bar))}',
    '.sk-note{position:absolute;max-width:min(28vw,310px);padding:10px 15px 8px 14px;border-radius:3px;color:#28344a;',
    'background:linear-gradient(225deg,transparent 8.5px,rgba(250,245,235,.90) 8.5px);',
    'filter:drop-shadow(0 0 .6px rgba(90,126,154,.55)) drop-shadow(0 8px 16px rgba(18,30,52,.22));',
    'font-family:"Kaiti SC","STKaiti","KaiTi","Songti SC",serif;transition:top .6s cubic-bezier(.2,.8,.2,1);will-change:transform,opacity}',
    '.sk-note::before{content:"";position:absolute;top:0;right:0;width:12px;height:12px;border-radius:0 0 0 2px;',
    'background:linear-gradient(225deg,transparent 50%,rgba(196,214,224,.95) 50%)}',
    '.sk-note::after{content:"";position:absolute;top:-6px;left:-7px;width:17px;height:11px;transform:rotate(-16deg);opacity:.9;',
    'background:#4f9dc0;clip-path:polygon(100% 50%,0 0,30% 50%,0 100%)}',
    '.sk-note p{margin:0;font-size:15px;line-height:1.6;letter-spacing:.05em;word-break:break-all}',
    '.sk-note span{display:block;margin-top:4px;text-align:right;font-size:12px;opacity:.66;letter-spacing:.06em}',
    '.sk-note em{font-style:normal;font-size:11px;color:#c8455a;border:1px solid rgba(200,69,90,.55);border-radius:999px;padding:0 6px;margin-right:6px;font-family:"PingFang SC",sans-serif}',
    '.sk-note.own{left:50%;top:26%;max-width:min(60vw,440px);background:linear-gradient(225deg,transparent 8.5px,rgba(255,244,218,.96) 8.5px);',
    'filter:drop-shadow(0 0 1px rgba(224,168,74,.95)) drop-shadow(0 0 22px rgba(255,200,110,.55));',
    'transform:translateX(-50%) scale(1.1);transition:top 1.2s cubic-bezier(.2,.8,.2,1),transform 1.2s cubic-bezier(.2,.8,.2,1),opacity 1.2s}',
    '.sk-note.own::after{background:#e0a84a;opacity:1}',
    '.sk-note.own p{font-size:17px;color:#4f3412}',
    '.sk-note.own.pinned{top:1%;transform:translateX(-50%) scale(.9)}',
    '#skyFly{position:fixed;inset:0;z-index:8;pointer-events:none;overflow:hidden}',
    '#skyFly svg{position:absolute;left:0;top:0;width:46px;height:46px;margin:-23px 0 0 -23px;filter:drop-shadow(0 0 10px rgba(255,214,136,.85))}',
    '#skyFly i{position:absolute;width:5px;height:5px;margin:-2.5px 0 0 -2.5px;border-radius:50%;background:#ffd98a;box-shadow:0 0 6px #7bd5f0;animation:skDot 1.3s ease-out forwards}',
    '@keyframes skDot{to{opacity:0;transform:scale(.3) translateY(6px)}}',
    '#card .paper.fold{animation:skFold .62s cubic-bezier(.55,0,.8,.35) forwards}',
    '@keyframes skFold{0%{transform:rotate(-1.2deg);opacity:1}55%{transform:rotate(-1.2deg) scale(.86,.3);opacity:1}100%{transform:rotate(-1.2deg) translateY(-4vh) scale(.12,.04);opacity:0}}',
    '#skybar{position:fixed;left:50%;bottom:max(10px,calc(var(--bar) / 2 - 19px));z-index:8;display:none;align-items:center;gap:4px;padding:4px 6px;border-radius:999px;',
    'background:linear-gradient(135deg,rgba(14,28,54,.76),rgba(10,20,40,.72));backdrop-filter:blur(14px) saturate(1.35);-webkit-backdrop-filter:blur(14px) saturate(1.35);',
    'border:1px solid rgba(255,226,168,.3);box-shadow:0 10px 30px rgba(4,10,24,.45),inset 0 1px 0 rgba(255,248,228,.18);',
    'transform:translateX(-50%);opacity:0;transition:opacity .6s,bottom .5s cubic-bezier(.2,.8,.2,1);max-width:calc(100vw - 16px);overflow-x:auto}',
    '#skybar.show{display:flex}#skybar.in{opacity:1}',
    '#skybar button{font:inherit;font-size:13px;letter-spacing:.1em;white-space:nowrap;color:#f6eedb;background:transparent;border:none;border-radius:999px;padding:7px 12px;cursor:pointer}',
    '#skybar button:hover{background:rgba(255,255,255,.12)}',
    '#skybar button.on{background:rgba(255,217,138,.22);color:#ffe4a8}',
    '#skybar button.sm{font-size:11px;opacity:.68;padding:7px 10px}',
    '#skybar .sk-sep{width:1px;height:16px;background:rgba(255,255,255,.22);flex:none}',
    '#skyToast{position:fixed;left:50%;bottom:calc(var(--bar) + 8px);z-index:8;transform:translate(-50%,6px);padding:7px 14px;border-radius:999px;pointer-events:none;',
    'background:rgba(14,24,44,.86);border:1px solid rgba(180,224,245,.26);font-size:13px;letter-spacing:.1em;opacity:0;transition:opacity .3s,transform .3s}',
    '#skyToast.show{opacity:1;transform:translate(-50%,0)}',
    '#linkBox{position:fixed;left:50%;bottom:calc(var(--bar) + 10px);z-index:8;transform:translateX(-50%);display:none;align-items:center;gap:8px;width:min(92vw,520px);',
    'padding:8px 10px;border-radius:12px;background:rgba(14,24,44,.9);border:1px solid rgba(180,224,245,.26)}',
    '#linkBox.show{display:flex}',
    '#linkBox input{flex:1;min-width:0;font:inherit;font-size:15px;color:#fff;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);border-radius:8px;padding:6px 8px;user-select:text;-webkit-user-select:text;touch-action:auto}',
    '#linkBox small{font-size:12px;opacity:.7;white-space:nowrap}',
    '#linkBox button{font:inherit;color:#fff;background:none;border:none;font-size:18px;cursor:pointer}',
    '#quietDot{position:fixed;right:18px;bottom:18px;z-index:8;width:14px;height:14px;padding:0;border-radius:50%;border:none;cursor:pointer;display:none;',
    'background:#ffd98a;box-shadow:0 0 0 4px rgba(255,217,138,.22),0 0 14px rgba(120,210,240,.75);animation:skPulse 2.4s ease-in-out infinite}',
    '@keyframes skPulse{50%{box-shadow:0 0 0 7px rgba(255,217,138,.12),0 0 18px rgba(255,200,110,.9)}}',
    'body.quiet #sky,body.quiet #skybar,body.quiet #tools,body.quiet #mixer,body.quiet #sub,body.quiet #act,body.quiet #linkBox{visibility:hidden!important;opacity:0!important}',
    '@media (orientation:portrait){.sk-note{max-width:44vw}.sk-note p{font-size:14px}.sk-note.own{max-width:84vw}}'
  ].join('');

  global.createSkyNotesModule = function (deps) {
    const getSunPos = deps.getSunPos;
    const pulseSunBloom = deps.pulseSunBloom;
    const hideCard = deps.hideCard;
    const hidePlane = deps.hidePlane;
    const swellAudio = deps.swellAudio;
    const toggleMixer = deps.toggleMixer;
    const closeMixer = deps.closeMixer;
    const isMixerOpen = deps.isMixerOpen;
    const openGuide = deps.openGuide;

    const seeded = (global.TIDELETTER_CONFIG && global.TIDELETTER_CONFIG.seededWishes) || [];
    const ui = {};
    const timers = [];
    const activeNotes = [];
    const rng = makeRng(199);

    let spawnInterval = 0;
    let launched = false;
    let entered = false;
    let ownNote = null;
    let queue = [];
    let cursor = 0;
    let showOthers = true;
    let quietMode = false;

    function el(tag, cls, txt) {
      const node = document.createElement(tag);
      if (cls) node.className = cls;
      if (txt != null) node.textContent = txt;
      return node;
    }

    function later(fn, ms) {
      const id = setTimeout(fn, ms);
      timers.push(id);
      return id;
    }

    function flyPlaneAnimation(x0, y0, onArrive) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const sun = getSunPos() || { x: w * 0.84, y: h * 0.24 };
      const pts = [[x0, y0], [x0 + w * 0.06, y0 + h * 0.1], [w * 0.7, h * 0.44], [sun.x, sun.y]];
      const bez = function (u, axis) {
        const inv = 1 - u;
        return inv * inv * inv * pts[0][axis] + 3 * inv * inv * u * pts[1][axis] + 3 * inv * u * u * pts[2][axis] + u * u * u * pts[3][axis];
      };
      ui.fly.textContent = '';
      const wrap = document.createElement('div');
      wrap.innerHTML = '<svg viewBox="-23 -23 46 46"><path d="M 20 0 L -16 -12 L -7 0 L -16 12 Z" fill="#fff4d6" stroke="#2c6384" stroke-width="1.6" stroke-linejoin="round"/><path d="M 20 0 L -7 0 L -12 7" fill="none" stroke="#2c6384" stroke-width="1.2" stroke-linejoin="round"/></svg>';
      const svg = wrap.firstChild;
      ui.fly.appendChild(svg);

      const t0 = performance.now();
      const dur = 2400;
      let lastDot = 0;
      function frame(now) {
        if (!ui.fly.contains(svg)) return;
        const p = Math.min(1, (now - t0) / dur);
        const u = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const x = bez(u, 0);
        const y = bez(u, 1);
        const u2 = Math.min(1, u + 0.01);
        const ang = Math.atan2(bez(u2, 1) - y, bez(u2, 0) - x) || 0;
        svg.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + ang.toFixed(3) + 'rad) scale(' + (1 - 0.55 * u).toFixed(3) + ')';
        svg.style.opacity = String(p > 0.85 ? (1 - p) / 0.15 : 1);
        if (now - lastDot > 45 && p < 0.96) {
          lastDot = now;
          const dot = el('i');
          dot.style.left = x.toFixed(1) + 'px';
          dot.style.top = y.toFixed(1) + 'px';
          dot.addEventListener('animationend', function () { dot.remove(); });
          ui.fly.appendChild(dot);
        }
        if (p < 1) requestAnimationFrame(frame);
        else { svg.remove(); if (onArrive) onArrive(); }
      }
      requestAnimationFrame(frame);
    }

    function buildNoteCard(item) {
      const box = el('div', 'sk-note' + (item.own ? ' own' : ''));
      box.appendChild(el('p', null, item.t));
      const sp = el('span');
      if (item.from) sp.appendChild(el('em', null, '来自海畔同学'));
      sp.appendChild(document.createTextNode('—— ' + (item.n || '海风来客')));
      box.appendChild(sp);
      return box;
    }

    function getSlots() { return window.innerWidth < window.innerHeight ? SLOTS_PORT : SLOTS_LAND; }

    function pickSlot() {
      const slots = getSlots();
      const isLand = slots === SLOTS_LAND;
      const used = new Set(activeNotes.map(function (x) { return x.slot; }));
      const free = slots.map(function (_, i) { return i; }).filter(function (i) {
        return !used.has(i) && !(isLand && used.has((i + 3) % 6)) && !(isLand && i === 4 && isMixerOpen());
      });
      return free.length ? free[Math.floor(rng() * free.length) % free.length] : -1;
    }

    function spawnOne() {
      if (!showOthers || quietMode || !queue.length || activeNotes.length >= MAX_ACTIVE) return;
      const slot = pickSlot();
      if (slot < 0) return;
      const item = queue[cursor % queue.length];
      cursor++;
      const pos = getSlots()[slot];
      const node = buildNoteCard(item);
      node.style.left = pos[0] + '%';
      node.style.top = pos[1] + '%';
      ui.sky.appendChild(node);

      const rot = (rng() - 0.5) * 5;
      const dx = (rng() - 0.5) * 44;
      const total = FADE_MS * 2 + HOLD_MS;
      const anim = node.animate([
        { opacity: 0, transform: 'translate(0,10px) rotate(' + rot + 'deg)' },
        { opacity: 1, transform: 'translate(' + (dx * 0.15) + 'px,6px) rotate(' + rot + 'deg)', offset: FADE_MS / total },
        { opacity: 1, transform: 'translate(' + dx + 'px,-8px) rotate(' + (rot * 0.6) + 'deg)', offset: (FADE_MS + HOLD_MS) / total },
        { opacity: 0, transform: 'translate(' + (dx * 1.15) + 'px,-14px) rotate(' + (rot * 0.5) + 'deg)' }
      ], { duration: total, easing: 'linear', fill: 'forwards' });

      const rec = { el: node, anim: anim, slot: slot };
      activeNotes.push(rec);
      anim.onfinish = function () {
        node.remove();
        const idx = activeNotes.indexOf(rec);
        if (idx >= 0) activeNotes.splice(idx, 1);
      };
    }

    function clearFloating(immediate) {
      activeNotes.splice(0).forEach(function (rec) {
        if (immediate) { rec.anim.cancel(); rec.el.remove(); return; }
        rec.anim.pause();
        rec.el.animate([{ opacity: getComputedStyle(rec.el).opacity }, { opacity: 0 }], { duration: 600, fill: 'forwards' })
          .onfinish = function () { rec.el.remove(); };
      });
    }

    function showOwnPinned() {
      if (!ownNote) return;
      const node = buildNoteCard(Object.assign({}, ownNote, { own: true }));
      ui.sky.appendChild(node);
      node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, fill: 'backwards' });
      later(function () { node.classList.add('pinned'); }, FADE_MS + PIN_MS);
    }

    function startSkyStream(prevOwn) {
      const shuf = seeded.slice();
      const sRng = makeRng(2026);
      for (let i = shuf.length - 1; i > 0; i--) {
        const j = Math.floor(sRng() * (i + 1));
        const tmp = shuf[i]; shuf[i] = shuf[j]; shuf[j] = tmp;
      }
      const seen = new Set(ownNote ? [noteKey(ownNote)] : []);
      const raw = loadList(RECV_KEY).map(function (r) { return { t: r.t, n: r.n, from: true }; })
        .concat(prevOwn.map(function (r) { return { t: r.t, n: r.n }; }))
        .concat(shuf);
      queue = raw.filter(function (r) {
        const k = noteKey(r);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      cursor = 0;
      const delay = 2300;
      later(showOwnPinned, delay);
      later(function () {
        spawnOne();
        spawnInterval = setInterval(spawnOne, SPAWN_MS);
      }, ownNote ? delay + FADE_MS + PIN_MS - 1500 : delay);
    }

    function relayPayload() {
      return [ownNote].concat(loadList(RECV_KEY)).filter(Boolean).slice(0, 3);
    }

    function toast(msg) {
      ui.toast.textContent = msg;
      ui.toast.classList.add('show');
      clearTimeout(ui.toastT);
      ui.toastT = setTimeout(function () { ui.toast.classList.remove('show'); }, 1900);
    }

    async function copyRelayLink() {
      const items = relayPayload();
      if (!items.length) return;
      const baseUrl = location.href.split('#')[0];
      const url = baseUrl + '#p=' + encodeRelay(items);
      try {
        await navigator.clipboard.writeText(url);
        if (global.TideSFX) global.TideSFX.sparkleToast();
        toast('海风传信链接已复制，发给同学吧');
      } catch (_) {
        ui.linkInput.value = url;
        ui.linkBox.classList.add('show');
        ui.linkInput.focus();
        ui.linkInput.select();
      }
    }

    function syncBar() {
      if (!ui.bar) return;
      const nBtn = ui.bar.querySelector('[data-k="notes"]');
      nBtn.classList.toggle('on', showOthers);
      nBtn.textContent = showOthers ? '看大家的信 · 开' : '看大家的信 · 关';
      ui.bar.querySelector('[data-k="mixer"]').classList.toggle('on', isMixerOpen());
      ui.bar.querySelector('[data-k="link"]').style.display = relayPayload().length ? '' : 'none';
      const mx = document.getElementById('mixer');
      ui.bar.style.bottom = isMixerOpen() && mx ? (mx.offsetHeight + 10) + 'px' : '';
    }

    function showBar() {
      ui.bar.classList.add('show');
      ui.bar.offsetWidth;
      ui.bar.classList.add('in');
      syncBar();
    }

    function setQuiet(on) {
      quietMode = on;
      document.body.classList.toggle('quiet', on);
      if (on) { closeMixer(); ui.linkBox.classList.remove('show'); }
    }

    function launchNote() {
      if (launched) return;
      launched = true;
      const t = cleanText(ui.text.value, MAX_TEXT_CHARS);
      const n = cleanText(ui.name.value, MAX_NAME_CHARS);
      const prev = loadList(OWN_KEY);
      ownNote = t ? { t: t, n: n } : null;
      if (ownNote) saveList(OWN_KEY, [{ t: t, n: n, at: Date.now() }].concat(prev).slice(0, 20));
      ui.text.blur(); ui.name.blur();

      const paper = document.querySelector('#card .paper');
      const rect = paper.getBoundingClientRect();
      paper.classList.add('fold');
      if (global.TideSFX) {
        global.TideSFX.paperFold(3);
        later(function () { if (global.TideSFX) global.TideSFX.whooshLaunch(true); }, 360);
      }
      later(function () { hideCard(); paper.classList.remove('fold'); }, 640);
      hidePlane();
      flyPlaneAnimation(rect.left + rect.width / 2, rect.top + rect.height * 0.45, function () {
        pulseSunBloom();
        if (global.TideSFX) global.TideSFX.sunriseBloom();
      });
      swellAudio();
      startSkyStream(prev);
      later(showBar, 2500);
    }

    function resetAll() {
      timers.splice(0).forEach(clearTimeout);
      clearInterval(spawnInterval);
      spawnInterval = 0;
      clearFloating(true);
      if (!ui.sky) return;
      ui.sky.textContent = '';
      ui.fly.textContent = '';
      ui.bar.classList.remove('show', 'in');
      ui.linkBox.classList.remove('show');
      setQuiet(false);
      launched = false;
      entered = false;
      ownNote = null;
      queue = [];
      cursor = 0;
      showOthers = true;
      if (ui.box) ui.box.classList.remove('show');
      if (ui.text) ui.text.value = '';
      if (ui.name) ui.name.value = '';
      const paper = document.querySelector('#card .paper');
      if (paper) paper.classList.remove('fold');
    }

    function mount() {
      const style = document.createElement('style');
      style.textContent = SKY_CSS;
      document.head.appendChild(style);

      ui.sky = el('div'); ui.sky.id = 'sky';
      ui.fly = el('div'); ui.fly.id = 'skyFly';
      ui.bar = el('div'); ui.bar.id = 'skybar';

      [
        ['notes', '看大家的信 · 开', 'on'],
        ['quiet', '静静看海'],
        ['guide', '校园档案'],
        ['link', '复制传信链接'],
        ['mixer', '滨海混音台'],
        ['sep'],
        ['again', '再看一遍', 'sm']
      ].forEach(function (cfg) {
        if (cfg[0] === 'sep') { ui.bar.appendChild(el('span', 'sk-sep')); return; }
        const btn = el('button', cfg[2] || '', cfg[1]);
        btn.dataset.k = cfg[0];
        ui.bar.appendChild(btn);
      });

      ui.toast = el('div'); ui.toast.id = 'skyToast';
      ui.linkBox = el('div'); ui.linkBox.id = 'linkBox';
      ui.linkInput = el('input'); ui.linkInput.readOnly = true; ui.linkInput.setAttribute('aria-label', '传信链接');
      const closeLink = el('button', null, '×');
      closeLink.setAttribute('aria-label', '关闭');
      ui.linkBox.append(ui.linkInput, el('small', null, '复制分享'), closeLink);

      ui.dot = el('button'); ui.dot.id = 'quietDot'; ui.dot.setAttribute('aria-label', '恢复界面');
      document.body.append(ui.sky, ui.fly, ui.bar, ui.toast, ui.linkBox, ui.dot);

      ui.box = document.getElementById('noteBox');
      ui.text = document.getElementById('noteText');
      ui.name = document.getElementById('noteName');
      const sendBtn = document.getElementById('noteSend');
      if (sendBtn) sendBtn.addEventListener('click', launchNote);
      [ui.text, ui.name].forEach(function (inp) {
        if (!inp) return;
        inp.addEventListener('input', function () {
          if (global.TideSFX) global.TideSFX.penScratch();
        });
      });

      [ui.bar, ui.linkBox, ui.dot].forEach(function (node) {
        ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'keydown', 'keyup'].forEach(function (ev) {
          node.addEventListener(ev, function (e) { e.stopPropagation(); });
        });
      });

      ui.bar.addEventListener('click', function (e) {
        const btn = e.target.closest('button');
        const key = btn && btn.dataset ? btn.dataset.k : null;
        if (key === 'notes') { showOthers = !showOthers; showOthers ? spawnOne() : clearFloating(false); }
        else if (key === 'quiet') setQuiet(true);
        else if (key === 'guide') openGuide();
        else if (key === 'link') copyRelayLink();
        else if (key === 'mixer') toggleMixer();
        else if (key === 'again') {
          const again = document.getElementById('againBtn');
          if (again) again.click();
        }
        syncBar();
      });

      closeLink.addEventListener('click', function () { ui.linkBox.classList.remove('show'); });
      ui.dot.addEventListener('click', function () { setQuiet(false); syncBar(); });
      window.addEventListener('mixer:toggle', syncBar);
      window.addEventListener('resize', function () { if (ui.bar.classList.contains('show')) syncBar(); });
      window.addEventListener('director:beat', function (e) {
        const d = e.detail || {};
        if (!(d.chapter && d.chapter.id === 'rooftop' && d.beat && d.beat.localIndex >= 5)) {
          if (launched || entered) resetAll();
          return;
        }
        if (launched) resetAll();
        if (!entered) {
          entered = true;
          later(function () { if (ui.box) ui.box.classList.add('show'); }, 1500);
        }
      });
    }

    return {
      mount: mount,
      parseIncomingHash: parseIncomingHash
    };
  };
})(window);
