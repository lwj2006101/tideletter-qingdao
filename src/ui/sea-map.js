/**
 * 潮汐来信 · TideLetter
 * 青岛山海校园等距 SVG 地图 (src/ui/sea-map.js)
 * 在经典双线性等距校园投影基础上深度融入青岛滨海地貌：
 *  - 校园东南面环抱蔚蓝黄海海湾、金色细沙滩与白色动态海浪纹
 *  - 伸向海面的青岛栈桥与八角红顶回澜阁、远海孤岛小青岛红白灯塔与旋转光晕、摇曳小白帆船与盘旋海鸥
 *  - 校内建筑采用青岛标志性“红瓦暖墙”配色，支持 5 大实景章节一键直达 + 实时集章联动 + M 键快捷呼出
 */
(function (global) {
  'use strict';

  function makeRng(seed) {
    let n = seed | 0;
    return function () {
      n = (n + 1831565813) | 0;
      let t = Math.imul(n ^ (n >>> 15), 1 | n);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const CORNERS = { W: [82, 396], N: [656, 56], SW: [428, 672], E: [1082, 310] };
  function proj(u, v) {
    const a = (1 - u) * (1 - v), b = u * (1 - v), c = (1 - u) * v, d = u * v;
    return [
      +(a * CORNERS.W[0] + b * CORNERS.N[0] + c * CORNERS.SW[0] + d * CORNERS.E[0]).toFixed(1),
      +(a * CORNERS.W[1] + b * CORNERS.N[1] + c * CORNERS.SW[1] + d * CORNERS.E[1]).toFixed(1)
    ];
  }
  const ptStr = function (u, v) { return proj(u, v).join(','); };
  const polyStr = function (pts) { return pts.map(function (p) { return ptStr(p[0], p[1]); }).join(' '); };
  const INK = '#1a233b';
  const VB_LAND = '46 36 1138 712';
  const VB_PORT = '156 144 776 376';

  const PINS = [
    { no: '00', name: '听潮窗台', ch: 'prologue', key: 'prologue', u: 0.1125, v: 0.2375, lift: 34, side: 'up' },
    { no: '01', name: '石大南门', ch: 'gate', key: 'gate', u: 0.62, v: 0.90, lift: 10, side: 'up' },
    { no: '02', name: '星夜操场', ch: 'playground', key: 'lamps', u: 0.33, v: 0.17, lift: 0, side: 'up' },
    { no: '03', name: '夜雨图书馆', ch: 'library', key: 'umbrella', u: 0.62, v: 0.45, lift: 22, side: 'left' },
    { no: '04', name: '观海天台', ch: 'rooftop', key: 'light', u: 0.78, v: 0.64, lift: 30, side: 'up' }
  ];

  const SOON_SPOTS = [
    ['讲堂群', 0.68, 0.24, 62],
    ['荟萃餐厅', 0.86, 0.20, 35],
    ['创造太阳广场', 0.585, 0.655, 10],
    ['抽油机广场', 0.44, 0.86, 36],
    ['海洋科创楼', 0.92, 0.64, 34]
  ];

  const STAMP_KEYS = ['prologue', 'gate', 'lamps', 'umbrella', 'light'];
  const NORTH_DORMS = [[0.45, 0.06, 0.068, 0.044, 18], [0.54, 0.10, 0.068, 0.044, 18], [0.64, 0.06, 0.07, 0.044, 19], [0.73, 0.10, 0.07, 0.044, 19], [0.83, 0.06, 0.072, 0.044, 19]];
  const TREES = [[0.54, 0.36, 10, '#539e68'], [0.46, 0.44, 11, '#64b274'], [0.55, 0.5, 9, '#72c07a'], [0.7, 0.35, 10, '#5aa46e'], [0.85, 0.36, 10, '#69b875'], [0.91, 0.4, 13, '#4f9662'], [0.94, 0.5, 12, '#60ae6c'], [0.88, 0.78, 13, '#4d9260'], [0.80, 0.84, 12, '#5aa46d'], [0.54, 0.89, 12, '#569f68'], [0.34, 0.88, 12, '#509964'], [0.16, 0.84, 12, '#549e68'], [0.36, 0.63, 11, '#5ca86d'], [0.25, 0.62, 10, '#559e68'], [0.07, 0.58, 11, '#559e68'], [0.08, 0.76, 12, '#509764'], [0.18, 0.13, 11, '#62ae70'], [0.39, 0.04, 10, '#58a26a'], [0.93, 0.15, 11, '#509764']];

  const pinBase = function (p) { const xy = proj(p.u, p.v); return [xy[0], xy[1] - p.lift]; };
  const pinTop = function (p) { const xy = pinBase(p); return [xy[0], xy[1] - 28]; };
  function pinTagRect(p) {
    const xy = pinTop(p);
    const w = 46 + p.name.length * 17, h = 26;
    return p.side === 'left'
      ? { x: xy[0] - 18 - w, y: xy[1] - h / 2, w: w, h: h, sx: xy[0] - 18 - w - 15, sy: xy[1] - 4 }
      : { x: xy[0] - w / 2, y: xy[1] - 46, w: w, h: h, sx: xy[0] + w / 2 + 15, sy: xy[1] - 37 };
  }

  const rng = makeRng(197);
  const rd = function (v) { return Math.round(v * 10) / 10; };
  const lerp2 = function (a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const lift2 = function (p, h) { return [p[0], p[1] - h]; };
  const f2 = function (p) { return rd(p[0]) + ',' + rd(p[1]); };
  const quad = function (a, b, c, d) { return 'M' + f2(a) + 'L' + f2(b) + 'L' + f2(c) + 'L' + f2(d) + 'Z'; };
  const uvRect = function (u0, v0, u1, v1) { return quad(proj(u0, v0), proj(u1, v0), proj(u1, v1), proj(u0, v1)); };

  // Qingdao Red-Tile Roofs & Warm Stone Walls Palette
  const PAL = {
    redtile: { top: '#cb6054', roof: '#b34b42', left: '#f4ece0', right: '#d2c0ac', win: '#7d9db8', winR: '#617e9b' },
    warm:    { top: '#d6745e', roof: '#be5846', left: '#f5e8d4', right: '#d0b59c', win: '#88a8c6', winR: '#6c89a8' },
    brick:   { top: '#c4564d', roof: '#a5403a', left: '#edc7b0', right: '#c4927a', win: '#f8f0e4', winR: '#eadcc9' },
    blue:    { top: '#8ac0e2', roof: '#6da8cf', left: '#eaf0f6', right: '#b2c4da', win: '#7fa2c2', winR: '#6483a4' },
    glass:   { top: '#e4f5fa', roof: '#c4e2ee', left: '#a2d8ee', right: '#70aecb', win: '#e4f8ff', winR: '#bbe2f4' }
  };

  function drawBuilding(u, v, du, dv, h, pal, opts) {
    pal = pal || PAL.redtile;
    opts = opts || {};
    const z = opts.z || 0;
    const p0 = proj(u, v), p1 = proj(u + du, v), p2 = proj(u + du, v + dv), p3 = proj(u, v + dv);
    const b0 = lift2(p0, z), b3 = lift2(p3, z), b2 = lift2(p2, z);
    const t0 = lift2(p0, z + h), t1 = lift2(p1, z + h), t2 = lift2(p2, z + h), t3 = lift2(p3, z + h);
    let out = '';
    if (!z && opts.shadow !== false) {
      const sh = function (q) { return [q[0] + 0.72 * h, q[1] + 0.26 * h]; };
      out += '<path d="M' + f2(p3) + 'L' + f2(p2) + 'L' + f2(p1) + 'L' + f2(sh(p1)) + 'L' + f2(sh(p2)) + 'L' + f2(sh(p3)) + 'Z" fill="rgba(22,38,62,.18)"/>';
    }
    out += '<g stroke="' + INK + '" stroke-width="1.25" stroke-linejoin="round">' +
      '<path d="' + quad(b0, b3, t3, t0) + '" fill="' + pal.left + '"/>' +
      '<path d="' + quad(b3, b2, t2, t3) + '" fill="' + pal.right + '"/>' +
      '<path d="' + quad(t0, t1, t2, t3) + '" fill="' + pal.top + '"/></g>';
    const rim = opts.rim !== undefined ? opts.rim : 0.13;
    if (rim > 0) {
      const rf = function (a, b) { return lift2(proj(u + du * a, v + dv * b), z + h); };
      out += '<path d="' + quad(rf(rim, rim), rf(1 - rim, rim), rf(1 - rim, 1 - rim), rf(rim, 1 - rim)) + '" fill="' + pal.roof + '" stroke="rgba(26,35,59,.32)" stroke-width=".8"/>';
    }
    if (opts.windows !== false && h >= 8) {
      const floors = Math.max(1, Math.round((h - 3) / (opts.floorH || 6.5)));
      const fh = (h - 3) / floors;
      const winFace = function (a, b) {
        const bays = Math.max(1, Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / (opts.bay || 8)));
        let d = '';
        for (let i = 0; i < floors; i++) {
          const y0 = z + 2 + i * fh + fh * 0.24, y1 = y0 + fh * 0.5;
          for (let j = 0; j < bays; j++) {
            const q0 = lerp2(a, b, (j + 0.24) / bays), q1 = lerp2(a, b, (j + 0.76) / bays);
            d += quad(lift2(q0, y0), lift2(q1, y0), lift2(q1, y1), lift2(q0, y1));
          }
        }
        return d;
      };
      out += '<path d="' + winFace(p0, p3) + '" fill="' + pal.win + '"/><path d="' + winFace(p3, p2) + '" fill="' + pal.winR + '"/>';
    }
    if (opts.units) out += drawBuilding(u + du * 0.52, v + dv * 0.28, du * 0.22, dv * 0.26, 4, PAL.redtile, { z: z + h, windows: false, rim: 0, shadow: false });
    if (opts.lit) {
      const wxy = lerp2(t3, t2, 0.18);
      out += '<rect x="' + rd(wxy[0] + 2) + '" y="' + rd(wxy[1] + 7) + '" width="4.5" height="5" fill="#ffd98a" stroke="' + INK + '" stroke-width=".7"/>';
    }
    return out;
  }

  function drawRoundTree(x, y, r, col) {
    col = col || '#5ca86d';
    const dark = '#3b8252';
    const c1 = [x, y - r * 1.05, r * 0.82], c2 = [x - r * 0.46, y - r * 0.74, r * 0.56], c3 = [x + r * 0.46, y - r * 0.8, r * 0.6];
    const circ = function (c, rad, f) { return '<circle cx="' + rd(c[0]) + '" cy="' + rd(c[1]) + '" r="' + rd(rad) + '" fill="' + f + '"/>'; };
    return '<ellipse cx="' + rd(x + r * 0.55) + '" cy="' + rd(y + 1) + '" rx="' + rd(r * 1.05) + '" ry="' + rd(r * 0.36) + '" fill="rgba(24,46,42,.2)"/>' +
      '<rect x="' + rd(x - 1.4) + '" y="' + rd(y - r * 0.6) + '" width="2.8" height="' + rd(r * 0.62) + '" fill="#7a5a44"/>' +
      [c1, c2, c3].map(function (c) { return circ(c, c[2] + 1.2, INK); }).join('') +
      circ(c2, c2[2], dark) + circ(c3, c3[2], dark) + circ(c1, c1[2], col) +
      '<ellipse cx="' + rd(c1[0] - r * 0.28) + '" cy="' + rd(c1[1] - r * 0.3) + '" rx="' + rd(r * 0.3) + '" ry="' + rd(r * 0.2) + '" fill="rgba(255,255,255,.32)"/>';
  }

  function drawPine(x, y, s) {
    let out = '<ellipse cx="' + rd(x + 5 * s) + '" cy="' + rd(y) + '" rx="' + rd(8 * s) + '" ry="' + rd(2.8 * s) + '" fill="rgba(24,46,42,.2)"/>';
    for (let i = 0; i < 3; i++) {
      const w = (9 - i * 2.2) * s, ty = y - (6 + i * 6.5) * s - 9 * s, by = y - i * 6.5 * s - 2 * s;
      out += '<path d="M' + rd(x - w) + ',' + rd(by) + 'L' + rd(x) + ',' + rd(ty) + 'L' + rd(x + w) + ',' + rd(by) + 'Z" fill="' + (i % 2 ? '#368058' : '#469666') + '" stroke="' + INK + '" stroke-width="1.1" stroke-linejoin="round"/>';
    }
    return out;
  }

  function drawWillow(x, y, r) {
    let s = '<ellipse cx="' + rd(x + r * 0.5) + '" cy="' + rd(y + 1) + '" rx="' + rd(r) + '" ry="' + rd(r * 0.34) + '" fill="rgba(24,46,42,.18)"/>' +
      '<rect x="' + rd(x - 1.2) + '" y="' + rd(y - r * 0.9) + '" width="2.4" height="' + rd(r * 0.9) + '" fill="#7a5a44"/>' +
      '<ellipse cx="' + rd(x) + '" cy="' + rd(y - r * 1.1) + '" rx="' + rd(r * 0.9) + '" ry="' + rd(r * 0.62) + '" fill="#82be7c" stroke="' + INK + '" stroke-width="1.2"/>';
    let d = '';
    for (let i = -3; i <= 3; i++) d += 'M' + rd(x + i * r * 0.24) + ',' + rd(y - r * 0.9) + 'q' + rd(i * 0.6) + ',' + rd(r * 0.4) + ' ' + rd(i * 0.3) + ',' + rd(r * 0.75);
    return s + '<path d="' + d + '" fill="none" stroke="#62a460" stroke-width="1.6" stroke-linecap="round"/>';
  }

  function drawTrack(xy, idx) {
    let lanes = '', stripes = '';
    for (let i = 1; i <= 4; i++) {
      const s = i * 1.8;
      lanes += '<rect x="' + (-25 + s) + '" y="' + (-48 + s) + '" width="' + (50 - 2 * s) + '" height="' + (96 - 2 * s) + '" rx="' + (25 - s) + '" fill="none" stroke="#f8dcd2" stroke-width=".6"/>';
    }
    for (let i = 0; i < 6; i++) if (i % 2) stripes += '<rect x="-15" y="' + (-33 + i * 11) + '" width="30" height="11" fill="#6cc07c"/>';
    return '<g transform="translate(' + xy[0] + ',' + xy[1] + ') rotate(34)">' +
      '<rect x="-25" y="-48" width="50" height="96" rx="25" fill="#7a3f3a" transform="translate(2.6,3.2)"/>' +
      '<rect x="-25" y="-48" width="50" height="96" rx="25" fill="#da735e" stroke="' + INK + '" stroke-width="2"/>' + lanes +
      '<clipPath id="cm-tc' + idx + '"><rect x="-15" y="-33" width="30" height="66" rx="15"/></clipPath>' +
      '<rect x="-15" y="-33" width="30" height="66" rx="15" fill="#59b06c"/><g clip-path="url(#cm-tc' + idx + ')">' + stripes + '</g>' +
      '<rect x="-15" y="-33" width="30" height="66" rx="15" fill="none" stroke="' + INK + '" stroke-width="1.4"/>' +
      '<g fill="none" stroke="#effbe9" stroke-width=".9"><line x1="-13" y1="0" x2="13" y2="0"/><circle r="5.5"/><rect x="-7" y="-31" width="14" height="7"/><rect x="-7" y="24" width="14" height="7"/></g>' +
      '<rect x="-3" y="-33.6" width="6" height="1.6" fill="#fff" stroke="' + INK + '" stroke-width=".5"/><rect x="-3" y="32" width="6" height="1.6" fill="#fff" stroke="' + INK + '" stroke-width=".5"/></g>';
  }

  function drawCourts(u, v, n) {
    let out = '<path d="' + uvRect(u - 0.006, v - 0.006, u + n * 0.026 + 0.006, v + 0.05) + '" fill="#4a8a62" stroke="' + INK + '" stroke-width="1.2"/>';
    for (let i = 0; i < n; i++) {
      const a = u + i * 0.026, b = a + 0.022;
      out += '<path d="' + uvRect(a, v, b, v + 0.044) + '" fill="' + (i === n - 1 ? '#d96f5a' : '#4a94cc') + '" stroke="#f4f8ff" stroke-width=".9"/>' +
        '<path d="M' + f2(proj(a, v + 0.022)) + 'L' + f2(proj(b, v + 0.022)) + '" stroke="#f4f8ff" stroke-width="1.2"/>';
    }
    return out;
  }

  // Qingdao Yellow Sea Bay + Golden Beach + Zhanqiao Pier + Xiaochingdao Lighthouse + Sailboats
  function drawQingdaoBay() {
    const sw = CORNERS.SW, se = CORNERS.E;
    // Deep turquoise Yellow Sea expanse surrounding the southeast & south coastline
    const seaPoly = [
      [sw[0] - 48, sw[1] + 10],
      [sw[0] + 64, sw[1] + 62],
      [se[0] + 82, se[1] + 148],
      [se[0] + 92, se[1] - 32],
      [se[0] + 8, se[1] - 8],
      [sw[0] - 2, sw[1] + 2]
    ].map(f2).join(' ');

    // Golden sandy coastline rim along the campus sea edge
    const beachStrip = 'M ' + f2([sw[0] - 6, sw[1] + 18]) +
      ' Q ' + f2([sw[0] + 180, sw[1] - 72]) + ' ' + f2([se[0] + 8, se[1] + 16]) +
      ' L ' + f2([se[0] + 26, se[1] + 30]) +
      ' Q ' + f2([sw[0] + 210, sw[1] - 42]) + ' ' + f2([sw[0] + 18, sw[1] + 34]) + ' Z';

    // Animated white coastal wave foam lines
    const wavePaths = [
      'M ' + f2([sw[0] + 58, sw[1] + 28]) + ' q 28 -18 56 -32 t 56 -30 t 56 -32',
      'M ' + f2([sw[0] + 230, sw[1] - 62]) + ' q 26 -16 54 -30 t 54 -30 t 54 -28',
      'M ' + f2([sw[0] + 120, sw[1] + 18]) + ' q 32 -18 64 -34 t 64 -34',
      'M ' + f2([se[0] - 120, se[1] + 132]) + ' q 28 -14 58 -30 t 58 -30'
    ];

    // Zhanqiao Trestle Pier & Octagonal Red-Roofed Huilan Pavilion extending into the bay
    const pierStart = proj(0.76, 1.0);
    const p0 = [pierStart[0] + 6, pierStart[1] + 18];
    const p1 = [pierStart[0] + 74, pierStart[1] + 60];
    const pierSvg =
      '<g class="cm-pier">' +
        '<line x1="' + rd(p0[0]) + '" y1="' + rd(p0[1] + 3) + '" x2="' + rd(p1[0]) + '" y2="' + rd(p1[1] + 3) + '" stroke="rgba(16,42,68,.35)" stroke-width="10" stroke-linecap="round"/>' +
        '<line x1="' + rd(p0[0]) + '" y1="' + rd(p0[1]) + '" x2="' + rd(p1[0]) + '" y2="' + rd(p1[1]) + '" stroke="' + INK + '" stroke-width="9" stroke-linecap="round"/>' +
        '<line x1="' + rd(p0[0]) + '" y1="' + rd(p0[1]) + '" x2="' + rd(p1[0]) + '" y2="' + rd(p1[1]) + '" stroke="#ebe2ce" stroke-width="6.2" stroke-linecap="round"/>' +
        '<line x1="' + rd(p0[0]) + '" y1="' + rd(p0[1]) + '" x2="' + rd(p1[0]) + '" y2="' + rd(p1[1]) + '" stroke="#ffd98a" stroke-width="1.2" stroke-dasharray="2 7"/>' +
        // Octagonal Huilan Pavilion at tip
        '<g transform="translate(' + rd(p1[0] + 6) + ',' + rd(p1[1] + 3) + ')">' +
          '<ellipse cy="4" rx="14" ry="8" fill="#e6dcc6" stroke="' + INK + '" stroke-width="1.4"/>' +
          '<rect x="-6.5" y="-9" width="13" height="10" rx="1.5" fill="#f7eedd" stroke="' + INK + '" stroke-width="1.2"/>' +
          '<path d="M-12,-6 L0,-16 L12,-6 Q0,-3 -12,-6 Z" fill="#c84c4e" stroke="' + INK + '" stroke-width="1.2" stroke-linejoin="round"/>' +
          '<path d="M-9,-13 L0,-22 L9,-13 Q0,-10.5 -9,-13 Z" fill="#b43e42" stroke="' + INK + '" stroke-width="1.1" stroke-linejoin="round"/>' +
          '<circle cy="-23.5" r="1.8" fill="#ffd98a" stroke="' + INK + '" stroke-width=".6"/>' +
        '</g>' +
      '</g>';

    // Xiaochingdao-style Coastal Lighthouse Islet off the east bay
    const lh = [se[0] + 32, se[1] + 72];
    const lighthouseSvg =
      '<g transform="translate(' + rd(lh[0]) + ',' + rd(lh[1]) + ')">' +
        '<ellipse cy="4" rx="20" ry="10" fill="rgba(255,255,255,.32)"/>' +
        '<ellipse cy="3" rx="14" ry="7" fill="#70808e" stroke="' + INK + '" stroke-width="1.2"/>' +
        '<ellipse cy="1" rx="10" ry="4.5" fill="#639a6d"/>' +
        '<circle cy="-25" r="16" fill="url(#cm-beacon)" class="cm-beacon"/>' +
        '<path d="M-4.2,0 L-3,-22 L3,-22 L4.2,0 Z" fill="#fbf5e8" stroke="' + INK + '" stroke-width="1.2"/>' +
        '<path d="M-3.7,-7 L3.7,-7 L3.4,-12 L-3.4,-12 Z" fill="#c8484c"/>' +
        '<path d="M-3.2,-17 L3.2,-17 L3,-21 L-3,-21 Z" fill="#c8484c"/>' +
        '<rect x="-2.6" y="-26" width="5.2" height="4" fill="#ffe79e" stroke="' + INK + '" stroke-width=".9"/>' +
        '<polygon points="-4,-26 0,-32 4,-26" fill="#c8484c" stroke="' + INK + '" stroke-width="1"/>' +
      '</g>';

    // Two gentle sailboats on the Yellow Sea
    const boat = function (x, y, s, cls) {
      return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><g class="cm-boat ' + cls + '">' +
        '<ellipse cy="4" rx="10" ry="3.2" fill="rgba(255,255,255,.36)"/>' +
        '<path d="M-9,0 L9,0 L6,4.5 L-6,4.5 Z" fill="#8b5a42" stroke="' + INK + '" stroke-width="1.1"/>' +
        '<path d="M0,-1 L0,-16 L8,-2 Z" fill="#fffaf0" stroke="' + INK + '" stroke-width="1"/>' +
        '<path d="M-1,-1 L-1,-13 L-7,-2 Z" fill="#e8f3f8" stroke="' + INK + '" stroke-width="1"/>' +
      '</g></g>';
    };

    return '<g class="cm-sea">' +
      '<polygon points="' + seaPoly + '" fill="url(#cm-ocean)" stroke="rgba(165,228,248,.45)" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="' + beachStrip + '" fill="#f2deb8" stroke="' + INK + '" stroke-width="1.4" opacity=".92"/>' +
      wavePaths.map(function (d, i) {
        return '<path class="cm-wave w' + (i % 2) + '" d="' + d + '" fill="none" stroke="rgba(240,252,255,.68)" stroke-width="2" stroke-linecap="round"/>';
      }).join('') +
      // Shimmering golden sunlight glints across Tangdao Bay water
      '<g class="cm-glints" fill="#fff2c2">' +
        [[sw[0] + 150, sw[1] + 5], [sw[0] + 225, sw[1] - 28], [sw[0] + 340, sw[1] - 68], [se[0] - 42, se[1] + 74], [se[0] - 115, se[1] + 108], [se[0] + 10, se[1] + 126]].map(function (pt, idx) {
          return '<path class="cm-glint g' + (idx % 3) + '" d="M' + rd(pt[0]) + ',' + rd(pt[1] - 5) + ' L' + rd(pt[0] + 1.6) + ',' + rd(pt[1] - 1.6) + ' L' + rd(pt[0] + 5) + ',' + rd(pt[1]) + ' L' + rd(pt[0] + 1.6) + ',' + rd(pt[1] + 1.6) + ' L' + rd(pt[0]) + ',' + rd(pt[1] + 5) + ' L' + rd(pt[0] - 1.6) + ',' + rd(pt[1] + 1.6) + ' L' + rd(pt[0] - 5) + ',' + rd(pt[1]) + ' L' + rd(pt[0] - 1.6) + ',' + rd(pt[1] - 1.6) + ' Z"/>';
        }).join('') +
      '</g>' +
      pierSvg + lighthouseSvg +
      boat(rd(sw[0] + 292), rd(sw[1] - 12), 1.0, 'b1') +
      boat(rd(se[0] - 86), rd(se[1] + 104), 0.85, 'b2') +
      '<text x="' + rd(sw[0] + 106) + '" y="' + rd(sw[1] + 44) + '" font-size="13" letter-spacing="4" fill="rgba(232,248,255,.76)" transform="rotate(-25 ' + rd(sw[0] + 106) + ' ' + rd(sw[1] + 44) + ')">唐 岛 湾 · 黄 海</text>' +
    '</g>';
  }

  function drawLake() {
    const path = 'M ' + ptStr(0.66, 0.3) + ' C ' + ptStr(0.58, 0.28) + ' ' + ptStr(0.54, 0.36) + ' ' + ptStr(0.55, 0.43) +
      ' C ' + ptStr(0.5, 0.46) + ' ' + ptStr(0.42, 0.46) + ' ' + ptStr(0.41, 0.52) +
      ' C ' + ptStr(0.4, 0.58) + ' ' + ptStr(0.47, 0.61) + ' ' + ptStr(0.52, 0.57) +
      ' C ' + ptStr(0.55, 0.54) + ' ' + ptStr(0.56, 0.49) + ' ' + ptStr(0.61, 0.46) +
      ' C ' + ptStr(0.68, 0.42) + ' ' + ptStr(0.72, 0.35) + ' ' + ptStr(0.66, 0.3) + ' Z';
    const c = proj(0.56, 0.44);
    let out = '<path d="' + path + '" fill="none" stroke="#e8dcbc" stroke-width="9" stroke-linejoin="round"/>' +
      '<path d="' + path + '" fill="url(#cm-lake)" stroke="' + INK + '" stroke-width="2"/>' +
      '<path d="' + path + '" fill="none" stroke="rgba(255,255,255,.48)" stroke-width="1.4" transform="translate(' + c[0] + ',' + c[1] + ') scale(.93) translate(' + (-c[0]) + ',' + (-c[1]) + ')"/>';
    let rip = '';
    [[0.62, 0.34, 22], [0.6, 0.39, 16], [0.47, 0.53, 18], [0.5, 0.56, 12], [0.66, 0.38, 12]].forEach(function (r) {
      const xy = proj(r[0], r[1]);
      rip += 'M' + rd(xy[0]) + ',' + rd(xy[1]) + 'q' + (r[2] / 2) + ',-3 ' + r[2] + ',0';
    });
    out += '<path d="' + rip + '" fill="none" stroke="rgba(255,255,255,.78)" stroke-width="1.5" stroke-linecap="round"/>';
    const pav = proj(0.63, 0.36);
    out += '<ellipse cx="' + pav[0] + '" cy="' + (pav[1] + 2) + '" rx="15" ry="7.5" fill="#e8dcbc" stroke="' + INK + '" stroke-width="1.2"/>' +
      '<ellipse cx="' + pav[0] + '" cy="' + (pav[1] + 1) + '" rx="12" ry="5.6" fill="#7fc07c"/>' +
      '<rect x="' + (pav[0] - 5) + '" y="' + (pav[1] - 8) + '" width="1.6" height="8" fill="#9a4a3a"/>' +
      '<rect x="' + (pav[0] + 3.4) + '" y="' + (pav[1] - 8) + '" width="1.6" height="8" fill="#9a4a3a"/>' +
      '<path d="M' + (pav[0] - 10) + ',' + (pav[1] - 7) + 'L' + pav[0] + ',' + (pav[1] - 16) + 'L' + (pav[0] + 10) + ',' + (pav[1] - 7) + 'Q' + pav[0] + ',' + (pav[1] - 5) + ' ' + (pav[0] - 10) + ',' + (pav[1] - 7) + 'Z" fill="#c84c4e" stroke="' + INK + '" stroke-width="1.1" stroke-linejoin="round"/>';
    const b0 = proj(0.548, 0.442), b1 = proj(0.597, 0.468);
    const mx = (b0[0] + b1[0]) / 2, my = (b0[1] + b1[1]) / 2 - 9;
    return out + '<path d="M' + f2(b0) + 'Q' + rd(mx) + ',' + rd(my) + ' ' + f2(b1) + '" fill="none" stroke="' + INK + '" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M' + f2(b0) + 'Q' + rd(mx) + ',' + rd(my) + ' ' + f2(b1) + '" fill="none" stroke="#c9a27a" stroke-width="4.6" stroke-linecap="round"/>';
  }

  function drawLibraryAndFountain() {
    const f = proj(0.625, 0.6), lib = proj(0.63, 0.47);
    let jets = '', beds = '', ribs = '';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      jets += 'M' + rd(f[0]) + ',' + rd(f[1] - 6) + 'q' + rd(Math.cos(a) * 4) + ',-8 ' + rd(Math.cos(a) * 8) + ',' + rd(Math.sin(a) * 3 + 2);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.785;
      beds += '<ellipse cx="' + rd(f[0] + Math.cos(a) * 26) + '" cy="' + rd(f[1] + Math.sin(a) * 14) + '" rx="7" ry="3.6" fill="' + (i % 2 ? '#84c27c' : '#9ed4ec') + '" stroke="' + INK + '" stroke-width=".8"/>';
    }
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, x = -30 + t * 62, y = -14 - Math.sin(t * Math.PI) * 9 + t * 6;
      ribs += 'M' + rd(x) + ',' + rd(y) + 'l0,10';
    }
    return '<g transform="translate(' + f[0] + ',' + f[1] + ')">' +
      '<ellipse rx="36" ry="20" fill="url(#cm-pave)" stroke="' + INK + '" stroke-width="1.8"/>' +
      '<ellipse rx="27" ry="15" fill="none" stroke="rgba(26,35,59,.25)" stroke-width=".8"/>' +
      '<ellipse rx="13" ry="7" fill="#d8cfc0" stroke="' + INK + '" stroke-width="1.2"/>' +
      // SVG《创造太阳》金色雕塑地标
      '<circle cy="-18" r="11" fill="url(#cm-beacon)" class="cm-beacon"/>' +
      '<path d="M-7,-2 Q-9,-13 -3,-18 M7,-2 Q9,-13 3,-18" fill="none" stroke="#9e6c44" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M-8,-2 L8,-2 L5,-6 L-5,-6 Z" fill="#8b5d3b" stroke="' + INK + '" stroke-width=".8"/>' +
      '<circle cy="-18" r="4.2" fill="#ffd978" stroke="#9e5a28" stroke-width="1"/>' +
      '</g>' +
      beds + '<path d="' + jets + '" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="1" stroke-linecap="round"/>' +
      '<g transform="translate(' + lib[0] + ',' + lib[1] + ')">' +
      '<ellipse cx="2" cy="11" rx="54" ry="29" fill="#d9ccb4" stroke="' + INK + '" stroke-width="1.6"/>' +
      '<ellipse cx="2" cy="7" rx="51" ry="27" fill="#efe6d3" stroke="' + INK + '" stroke-width="1.6"/>' +
      '<path d="M -38 4 C -32 -30, 22 -36, 40 -6 L 40 16 C 20 -12, -26 -8, -38 22 Z" fill="#bcd2e8" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M -32 6 C -26 -20, 18 -24, 34 -2 L 34 10 C 18 -10, -22 -6, -32 16 Z" fill="url(#cm-glass)" stroke="' + INK + '" stroke-width="1.2"/>' +
      '<path d="' + ribs + '" stroke="rgba(26,35,59,.35)" stroke-width=".7"/>' +
      '<path d="M -42 -4 C -34 -40, 26 -46, 45 -12 C 24 -26, -24 -22, -42 8 Z" fill="#faf4e8" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M -34 -6 C -26 -32, 20 -36, 37 -12" fill="none" stroke="#c85c52" stroke-width="2.6" stroke-linecap="round"/></g>';
  }

  function drawSouthGate() {
    const xy = proj(0.62, 0.94);
    const arch = 'M ' + (xy[0] - 16) + ' ' + (xy[1] - 2) + ' L ' + (xy[0] - 16) + ' ' + (xy[1] - 18) + ' Q ' + xy[0] + ' ' + (xy[1] - 30) + ' ' + (xy[0] + 16) + ' ' + (xy[1] - 18) + ' L ' + (xy[0] + 16) + ' ' + (xy[1] - 2);
    return '<ellipse cx="' + xy[0] + '" cy="' + (xy[1] + 4) + '" rx="40" ry="14" fill="url(#cm-pave)" stroke="' + INK + '" stroke-width="1.5"/>' +
      drawBuilding(0.555, 0.905, 0.04, 0.03, 12, PAL.warm, { windows: false, rim: 0.18 }) +
      drawBuilding(0.655, 0.905, 0.04, 0.03, 12, PAL.warm, { windows: false, rim: 0.18 }) +
      '<path d="' + arch + '" fill="none" stroke="' + INK + '" stroke-width="5.5" stroke-linecap="round"/>' +
      '<path d="' + arch + '" fill="none" stroke="#f6eedb" stroke-width="3" stroke-linecap="round"/>' +
      '<rect x="' + (xy[0] - 7) + '" y="' + (xy[1] - 29) + '" width="14" height="4.5" rx="1" fill="#d26254" stroke="' + INK + '" stroke-width=".9"/>';
  }

  function drawClockTower() {
    const r = lift2(proj(0.672, 0.243), 32), s = lift2(proj(0.688, 0.259), 32), a = lift2(proj(0.672, 0.259), 32), tip = lift2(proj(0.68, 0.251), 45);
    const clk = lerp2(lift2(proj(0.672, 0.243), 26), lift2(proj(0.672, 0.259), 26), 0.5);
    return drawBuilding(0.672, 0.243, 0.016, 0.016, 32, PAL.warm, { windows: false, rim: 0 }) +
      '<g stroke="' + INK + '" stroke-width="1.1" stroke-linejoin="round"><path d="M' + f2(r) + 'L' + f2(a) + 'L' + f2(tip) + 'Z" fill="#c8504a"/><path d="M' + f2(a) + 'L' + f2(s) + 'L' + f2(tip) + 'Z" fill="#9b3a36"/></g>' +
      '<ellipse cx="' + rd(clk[0]) + '" cy="' + rd(clk[1]) + '" rx="3.2" ry="3.6" fill="#fbf6ea" stroke="' + INK + '" stroke-width=".8"/>';
  }

  function drawGreenhouse() {
    const r = lift2(proj(0.922, 0.635), 16), s = lift2(proj(0.922, 0.68), 16), a = lift2(proj(0.904, 0.635), 9), c = lift2(proj(0.904, 0.68), 9), l = lift2(proj(0.94, 0.68), 9), d = lift2(proj(0.94, 0.635), 9);
    return drawBuilding(0.904, 0.635, 0.036, 0.045, 9, PAL.glass, { windows: false, rim: 0 }) +
      '<g stroke="' + INK + '" stroke-width="1.1" stroke-linejoin="round" fill-opacity=".86"><path d="M' + f2(a) + 'L' + f2(c) + 'L' + f2(s) + 'L' + f2(r) + 'Z" fill="#d8f2f8"/><path d="M' + f2(r) + 'L' + f2(s) + 'L' + f2(l) + 'L' + f2(d) + 'Z" fill="#a8d8e8"/></g>';
  }

  function drawCloudsAndGulls() {
    const cloud = function (x, y, s, cls) {
      return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')" opacity=".92"><g class="cm-cloud ' + cls + '">' +
        '<path d="M-46,12 Q-50,-6 -30,-6 Q-26,-24 -6,-20 Q4,-34 22,-22 Q44,-26 44,-6 Q60,-2 52,12 Z" fill="#fbf8f2" stroke="rgba(26,35,59,.35)" stroke-width="1.4"/>' +
        '<path d="M-38,12 Q-12,6 14,10 Q34,13 48,8" fill="none" stroke="rgba(150,175,205,.45)" stroke-width="2"/></g></g>';
    };
    let gulls = '';
    [[985, 208, 1.1], [1008, 198, 0.85], [1028, 215, 0.95], [168, 290, 0.85], [186, 282, 0.72], [860, 560, 1.0], [882, 548, 0.8]].forEach(function (g) {
      gulls += 'M' + (g[0] - 6 * g[2]) + ',' + g[1] + 'q' + (3 * g[2]) + ',-4 ' + (6 * g[2]) + ',0q' + (3 * g[2]) + ',-4 ' + (6 * g[2]) + ',0';
    });
    return cloud(154, 146, 1.02, 'c1') + cloud(1010, 110, 0.94, 'c2') + cloud(1086, 565, 0.82, 'c3') + cloud(248, 678, 0.68, 'c1') +
      '<path d="' + gulls + '" fill="none" stroke="rgba(246,248,255,.84)" stroke-width="1.6" stroke-linecap="round"/>' +
      '<g transform="translate(114,650)"><circle r="24" fill="rgba(246,238,219,.12)" stroke="rgba(190,228,245,.48)" stroke-width="1.2"/>' +
      '<g transform="rotate(-56)"><path d="M0,-21 L5,0 L0,4 L-5,0 Z" fill="#e05a4a" stroke="' + INK + '" stroke-width=".8"/>' +
      '<path d="M0,21 L5,0 L0,-4 L-5,0 Z" fill="#f6eedb" stroke="' + INK + '" stroke-width=".8"/>' +
      '<text y="-26" text-anchor="middle" font-size="11" fill="#f6eedb" transform="rotate(56 0 -30)">N</text></g></g>';
  }

  function buildBaseSvg() {
    const W = CORNERS.W, N = CORNERS.N, SW = CORNERS.SW, E = CORNERS.E;
    const drop = function (p, dy) { return [p[0], p[1] + dy]; };
    const forbidden = [];
    PINS.forEach(function (p) {
      const r = pinTagRect(p), tp = pinTop(p), bp = pinBase(p);
      forbidden.push([r.x - 6, r.y - 8, r.x + r.w + 6, bp[1] + 4], [r.sx - 18, r.sy - 18, r.sx + 18, r.sy + 18], [tp[0] - 16, tp[1] - 22, tp[0] + 16, bp[1] + 4]);
    });
    const canPlaceTree = function (x, y, rad) {
      return forbidden.every(function (b) { return x + rad < b[0] || x - rad > b[2] || y < b[1] || y - rad * 2.4 > b[3]; });
    };

    let s = '<g class="cm-base">';
    s += '<ellipse cx="615" cy="390" rx="600" ry="335" fill="url(#cm-sky)"/>';
    s += drawQingdaoBay();
    s += '<polygon points="' + f2(drop(W, 38)) + ' ' + f2(drop(N, 38)) + ' ' + f2(drop(E, 42)) + ' ' + f2(drop(SW, 46)) + '" fill="rgba(4,12,28,.45)" filter="url(#cm-blur)"/>';
    s += '<path d="' + quad(W, SW, drop(SW, 20), drop(W, 20)) + '" fill="#7f6450" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>';
    s += '<path d="' + quad(SW, E, drop(E, 20), drop(SW, 20)) + '" fill="#c8a87e" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>';
    s += '<path d="M' + f2(W) + 'L' + f2(SW) + 'L' + f2(E) + 'L' + f2(drop(E, 4)) + 'L' + f2(drop(SW, 4.5)) + 'L' + f2(drop(W, 4)) + 'Z" fill="#7ab26c"/>';
    s += '<polygon points="' + polyStr([[0, 0], [1, 0], [1, 1], [0, 1]]) + '" fill="url(#cm-grass)" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>';

    const patch = function (a, b, c, d, fill, extra) { return '<path d="' + uvRect(a, b, c, d) + '" fill="' + fill + '" ' + (extra || '') + '/>'; };
    s += patch(0.18, 0.05, 0.46, 0.3, '#c2dab0') + patch(0.66, 0.5, 0.92, 0.8, 'url(#cm-pave)', 'opacity=".9"') +
      patch(0.68, 0.7, 0.76, 0.78, '#a4d094', 'stroke="#629a5e" stroke-width="1.6"') +
      patch(0.8, 0.7, 0.9, 0.78, '#a4d094', 'stroke="#629a5e" stroke-width="1.6"') +
      patch(0.26, 0.72, 0.56, 0.94, '#bed8ac') + patch(0.88, 0.3, 0.98, 0.92, '#8bb984') + patch(0.4, 0.27, 0.74, 0.64, '#b0d6a0', 'opacity=".7"');

    // Coastal boardwalk promenade along the sea edge
    const wall = 'M' + ptStr(0.012, 0.012) + 'L' + ptStr(0.988, 0.012) + 'L' + ptStr(0.988, 0.988) + 'L' + ptStr(0.69, 0.988) +
      'M' + ptStr(0.555, 0.988) + 'L' + ptStr(0.012, 0.988) + 'L' + ptStr(0.012, 0.56) + 'M' + ptStr(0.012, 0.49) + 'L' + ptStr(0.012, 0.012);
    s += '<path d="' + wall + '" fill="none" stroke="' + INK + '" stroke-width="4.2" stroke-linejoin="round"/><path d="' + wall + '" fill="none" stroke="#f0e7d6" stroke-width="2.2" stroke-linejoin="round"/>';

    const rLoop = 'M ' + ptStr(0.41, 0.25) + ' L ' + ptStr(0.84, 0.27) + ' L ' + ptStr(0.88, 0.8) + ' L ' + ptStr(0.42, 0.86) + ' L ' + ptStr(0.36, 0.56) + ' Z';
    const rHoriz = 'M ' + ptStr(-0.01, 0.525) + ' L ' + ptStr(0.36, 0.54) + ' L ' + ptStr(0.56, 0.56) + ' L ' + ptStr(0.86, 0.54);
    const rGate = 'M ' + ptStr(0.625, 0.995) + ' L ' + ptStr(0.625, 0.56);
    const rNorth = 'M ' + ptStr(0.18, 0.52) + ' L ' + ptStr(0.4, 0.24) + ' L ' + ptStr(0.76, 0.24);
    const road = function (d, w, dash) {
      return '<path d="' + d + '" stroke="' + INK + '" stroke-width="' + (w + 3) + '"/>' +
        '<path d="' + d + '" stroke="#d9d0bd" stroke-width="' + (w + 1.2) + '"/>' +
        '<path d="' + d + '" stroke="#f5eddc" stroke-width="' + (w - 0.6) + '"/>' +
        (dash ? '<path d="' + d + '" stroke="#fff" stroke-width="1" stroke-dasharray="6 6" opacity=".85"/>' : '');
    };
    s += '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="' + rNorth + '" stroke="' + INK + '" stroke-width="8"/><path d="' + rNorth + '" stroke="#efe6d3" stroke-width="5.5"/>' +
      road(rLoop, 9) + road(rHoriz, 10, true) + road(rGate, 12, true) + '</g>';

    s += drawLake();
    s += drawTrack(proj(0.27, 0.16), 0) + drawTrack(proj(0.35, 0.16), 1);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, c = proj(0.35, 0.16);
      s += '<circle cx="' + rd(c[0] + Math.cos(a) * 46) + '" cy="' + rd(c[1] + Math.sin(a) * 34) + '" r="2.6" fill="#ffd98a" stroke="' + INK + '" stroke-width=".8"/>';
    }
    s += drawCourts(0.315, 0.405, 3) + drawCourts(0.395, 0.2, 2);

    // Qingdao Red-Tiled Campus Buildings
    s += NORTH_DORMS.map(function (b) { return drawBuilding(b[0], b[1], b[2], b[3], b[4], PAL.redtile, { units: true }); }).join('');
    s += drawBuilding(0.06, 0.09, 0.055, 0.06, 40, PAL.redtile, { units: true });
    s += drawBuilding(0.08, 0.21, 0.065, 0.055, 34, PAL.warm, { lit: true });
    s += drawBuilding(0.09, 0.35, 0.08, 0.065, 20, PAL.redtile);
    s += drawBuilding(0.83, 0.19, 0.065, 0.055, 13, PAL.blue, { units: true });
    s += drawClockTower();
    s += drawBuilding(0.27, 0.4, 0.06, 0.06, 10, PAL.blue, { windows: false });
    s += drawBuilding(0.7, 0.52, 0.06, 0.06, 24, PAL.redtile, { units: true });
    s += drawBuilding(0.84, 0.6, 0.05, 0.08, 22, PAL.brick);
    s += drawBuilding(0.74, 0.6, 0.08, 0.07, 30, PAL.warm, { units: false });
    const rt = proj(0.78, 0.635);
    s += '<ellipse cx="' + rt[0] + '" cy="' + (rt[1] - 30) + '" rx="22" ry="8" fill="rgba(255,217,138,.62)"/><ellipse cx="' + rt[0] + '" cy="' + (rt[1] - 30) + '" rx="12" ry="4.4" fill="rgba(255,238,194,.85)"/>';
    s += drawGreenhouse();
    s += drawBuilding(0.3, 0.76, 0.07, 0.05, 18, PAL.brick);
    s += drawBuilding(0.405, 0.855, 0.07, 0.05, 22, PAL.glass, { units: true, bay: 6 });
    // SVG 游梁式抽油机（磕头机）校园工业文化地标
    const pj = proj(0.44, 0.855);
    s += '<g transform="translate(' + rd(pj[0]) + ',' + rd(pj[1] - 4) + ')">' +
      '<ellipse cy="3" rx="14" ry="6" fill="#d9d0be" stroke="' + INK + '" stroke-width="1"/>' +
      '<path d="M-6,2 L0,-14 L6,2" fill="none" stroke="#2c3e5e" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<line x1="-11" y1="-11" x2="10" y2="-16" stroke="#c84440" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M-13,-14 Q-15,-9 -11,-7" fill="none" stroke="#f0bd48" stroke-width="2.4" stroke-linecap="round"/>' +
      '<line x1="-12" y1="-8" x2="-12" y2="2" stroke="#dce2e8" stroke-width="1.2"/>' +
      '<circle cx="9" cy="-3" r="3" fill="#f0bd48" stroke="' + INK + '" stroke-width=".8"/>' +
      '</g>';
    s += drawLibraryAndFountain() + drawSouthGate();

    const treeList = [];
    for (let v = 0.62; v <= 0.84; v += 0.044) [0.603, 0.647].forEach(function (u) { treeList.push(['r', u, v, 6.2, '#62b074']); });
    for (let u = 0.06; u <= 0.33; u += 0.05) [0.505, 0.565].forEach(function (v) { treeList.push(['r', u, v, 6.2, '#58a46c']); });
    TREES.forEach(function (t) { treeList.push(['r', t[0], t[1], t[2], t[3]]); });
    for (let i = 0; i < 14; i++) treeList.push(['r', 0.885 + rng() * 0.08, 0.32 + rng() * 0.56, 9 + rng() * 5, rng() < 0.5 ? '#4c9460' : '#408656']);
    [[0.43, 0.47], [0.53, 0.6], [0.59, 0.3], [0.7, 0.42], [0.4, 0.56]].forEach(function (w) { treeList.push(['w', w[0], w[1], 9]); });
    for (let i = 0; i < 8; i++) treeList.push(['p', 0.18 + i * 0.035, 0.025 + (i % 2) * 0.012, 0.9 + (i % 3) * 0.12]);
    treeList.sort(function (a, b) { return proj(a[1], a[2])[1] - proj(b[1], b[2])[1]; });
    treeList.forEach(function (t) {
      const xy = proj(t[1], t[2]);
      if (canPlaceTree(xy[0], xy[1], t[0] === 'p' ? 9 : t[3])) {
        s += t[0] === 'w' ? drawWillow(xy[0], xy[1], t[3]) : t[0] === 'p' ? drawPine(xy[0], xy[1], t[3]) : drawRoundTree(xy[0], xy[1], t[3], t[4]);
      }
    });

    return s + drawCloudsAndGulls() + '</g>';
  }

  function buildDefs() {
    return '<defs>' +
      '<linearGradient id="cm-ocean" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#68c6e0"/><stop offset=".45" stop-color="#2f8cb4"/><stop offset="1" stop-color="#184e78"/></linearGradient>' +
      '<linearGradient id="cm-lake" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b4ecf6"/><stop offset=".55" stop-color="#76c4e0"/><stop offset="1" stop-color="#4898c0"/></linearGradient>' +
      '<linearGradient id="cm-glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a6e6f6"/><stop offset=".5" stop-color="#e8fbff"/><stop offset="1" stop-color="#7fd0ea"/></linearGradient>' +
      '<radialGradient id="cm-beacon" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe7a0" stop-opacity=".95"/><stop offset=".5" stop-color="#ffd080" stop-opacity=".35"/><stop offset="1" stop-color="#ffd080" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="cm-sky" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3c6ea0" stop-opacity=".5"/><stop offset=".7" stop-color="#243a68" stop-opacity=".22"/><stop offset="1" stop-color="#101a34" stop-opacity="0"/></radialGradient>' +
      '<pattern id="cm-grass" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#a2c896"/><path d="M4 7l1.6-3.4M6.4 7l-.8-3.6M16 19l1.6-3.4M18.4 19l-.8-3.6M21 6l1.2-2.6" stroke="#8ab480" stroke-width="1.1" stroke-linecap="round"/><circle cx="11" cy="13" r=".9" fill="#c0dcb0"/></pattern>' +
      '<pattern id="cm-pave" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="14" fill="#efe5cf"/><path d="M0 7h14M7 0v14" stroke="#e0d3b8" stroke-width=".9"/></pattern>' +
      '<filter id="cm-blur" x="-10%" y="-10%" width="120%" height="130%"><feGaussianBlur stdDeviation="14"/></filter>' +
      '<filter id="cm-drop" x="-20%" y="-30%" width="140%" height="190%"><feDropShadow dx="0" dy="2.2" stdDeviation="1.6" flood-color="#081224" flood-opacity=".38"/></filter>' +
    '</defs>';
  }

  function buildRoutePath() {
    const pts = PINS.map(pinTop);
    const bend = [0.3, -0.2, 0.3, -0.2];
    let d = 'M ' + pts[0][0] + ' ' + pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      let nx = -dy / len, ny = dx / len;
      if (ny < 0) { nx = -nx; ny = -ny; }
      const cx = (a[0] + b[0]) / 2 + nx * bend[i - 1] * len;
      const cy = (a[1] + b[1]) / 2 + ny * bend[i - 1] * len;
      d += ' Q ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + b[0] + ' ' + b[1];
    }
    return d;
  }

  function buildMailbox(raised) {
    return '<g class="cm-bob"><rect x="-2.2" y="4" width="4.4" height="13" rx="1" fill="#23486e" stroke="' + INK + '" stroke-width="1.5"/>' +
      '<path d="M -11 6 L -11 -4 A 11 9 0 0 1 11 -4 L 11 6 Z" fill="#3a7eb4" stroke="' + INK + '" stroke-width="1.7"/>' +
      '<path d="M -8 5 L -8 -3 A 8 6.5 0 0 1 8 -3 L 8 5 Z" fill="#f9f2e2" stroke="' + INK + '" stroke-width="1.2"/>' +
      '<rect x="-5.5" y="-3.5" width="11" height="2.8" rx="1.2" fill="#c84c4e" stroke="' + INK + '" stroke-width=".9"/>' +
      '<g transform="' + (raised ? 'translate(10.5,-2)' : 'translate(10.5,0) rotate(56)') + '"><line x1="0" y1="0" x2="0" y2="-11" stroke="#f7efdf" stroke-width="2.2" stroke-linecap="round"/><rect x="0" y="-12" width="6.5" height="5" rx="1" fill="#f05252" stroke="' + INK + '" stroke-width="1"/></g></g>';
  }

  const MAP_CSS = [
    '#cmap{position:fixed;inset:0;z-index:10;display:none;align-items:center;justify-content:center;outline:none;',
    'background:rgba(6,12,26,.66);opacity:0;transition:opacity .35s;touch-action:none}',
    '#cmap.show{display:flex}#cmap.in{opacity:1}',
    '#cmap .cm-panel{position:relative;width:min(96vw,1200px);max-height:96vh;display:flex;flex-direction:column;padding:14px 18px 12px;',
    'border-radius:18px;background:linear-gradient(165deg,rgba(14,28,54,.92),rgba(9,18,36,.95));backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);',
    'border:1px solid rgba(255,226,168,.26);box-shadow:0 26px 84px rgba(2,8,22,.66),inset 0 1px 0 rgba(255,248,228,.18);',
    'transform:translateY(10px) scale(.985);transition:transform .35s}',
    '#cmap.in .cm-panel{transform:none}',
    '#cmap .cm-head{display:flex;align-items:center;gap:12px;letter-spacing:.18em;padding:0 2px 6px}',
    '#cmap .cm-head b{font-weight:500;font-size:clamp(15px,1.8vw,19px);color:#fff8ec}',
    '#cmap .cm-head span{font-size:12px;opacity:.7;letter-spacing:.1em;color:#b2dcf0}',
    '#cmap .cm-x{margin-left:auto;font:inherit;font-size:20px;line-height:1;width:34px;height:34px;border-radius:50%;cursor:pointer;',
    'color:#fff;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.22)}',
    '#cmap .cm-x:hover{background:rgba(255,255,255,.18)}',
    '#cmap svg{display:block;width:100%;height:auto;max-height:calc(96vh - 96px);font-family:inherit}',
    '#cmap .cm-foot{margin:4px 0 0;text-align:center;font-size:12px;letter-spacing:.12em;opacity:.68;color:#b8d8ec}',
    '#cmap .cm-route{animation:cmDash 1.1s linear infinite}',
    '@keyframes cmDash{to{stroke-dashoffset:-10}}',
    '#cmap .cm-bob{animation:cmBob 2.8s ease-in-out infinite}',
    '@keyframes cmBob{50%{transform:translateY(-3px)}}',
    '#cmap .cm-wave{animation:cmWave 4.5s ease-in-out infinite alternate}',
    '#cmap .cm-wave.w1{animation-delay:-2.2s}',
    '@keyframes cmWave{from{transform:translate(0,0);opacity:.48}to{transform:translate(6px,-3px);opacity:.82}}',
    '#cmap .cm-beacon{animation:cmBeacon 2.8s ease-in-out infinite}',
    '@keyframes cmBeacon{0%,100%{opacity:.45;transform:scale(.85)}50%{opacity:1;transform:scale(1.18)}}',
    '#cmap .cm-boat{animation:cmBoat 4.2s ease-in-out infinite alternate}',
    '#cmap .cm-boat.b2{animation-delay:-1.9s}',
    '@keyframes cmBoat{from{transform:translate(0,0) rotate(-3deg)}to{transform:translate(4px,-2px) rotate(3deg)}}',
    '#cmap .cm-glint{animation:cmGlint 3.2s ease-in-out infinite}',
    '#cmap .cm-glint.g1{animation-delay:-1.1s}#cmap .cm-glint.g2{animation-delay:-2.2s}',
    '@keyframes cmGlint{0%,100%{opacity:.22}50%{opacity:.95}}',
    '#cmap .cm-pin{cursor:pointer;outline:none}',
    '#cmap .cm-tag rect{fill:#f6eedb;stroke:' + INK + ';stroke-width:2;transition:fill .2s;filter:url(#cm-drop)}',
    '#cmap .cm-cloud{animation:cmDrift 14s ease-in-out infinite alternate}',
    '#cmap .cm-cloud.c2{animation-duration:18s;animation-delay:-6s}#cmap .cm-cloud.c3{animation-duration:16s;animation-delay:-3s}',
    '@keyframes cmDrift{to{transform:translateX(16px)}}',
    '#cmap .cm-tag text{font-size:17px;fill:#1f2e48;letter-spacing:.06em}',
    '#cmap .cm-no{fill:#c84c4e;font-weight:700}',
    '#cmap .cm-pin:hover .cm-tag rect,#cmap .cm-pin:focus-visible .cm-tag rect{fill:#ffe9b8}',
    '#cmap .cm-pin.off{cursor:default;opacity:.38;filter:grayscale(1)}',
    '#cmap .cm-badge{display:none}',
    '#cmap .cm-badge circle{fill:#f6eedb;stroke:' + INK + ';stroke-width:2}',
    '#cmap .cm-badge text{font-size:19px;font-weight:700;fill:#c84c4e}',
    '#cmap .cm-stamp-o{fill:rgba(246,238,219,.52);stroke:rgba(26,35,59,.42);stroke-width:1.6;stroke-dasharray:3 2.6}',
    '#cmap .cm-stamp-i{fill:none;stroke:none}',
    '#cmap .cm-stamp text{font-size:13px;fill:rgba(26,35,59,.44)}',
    '#cmap .cm-stamp.on .cm-stamp-o{fill:rgba(255,242,238,.92);stroke:#c84c4e;stroke-width:2.2;stroke-dasharray:none}',
    '#cmap .cm-stamp.on .cm-stamp-i{stroke:#c84c4e;stroke-width:.8}',
    '#cmap .cm-stamp.on text{fill:#c84c4e;font-weight:700}',
    '#cmap .cm-soon{cursor:help;opacity:.92}',
    '#cmap .cm-soon-l{font-size:13.5px;font-weight:600;fill:#fff8e6;letter-spacing:.08em;paint-order:stroke;stroke:rgba(10,20,38,.88);stroke-width:4.2px;stroke-linejoin:round}',
    '#cmap .cm-list{display:none;list-style:none;margin:6px 0 0;padding:0}',
    '#cmap .cm-list button{width:100%;display:flex;align-items:center;gap:12px;font:inherit;color:#fff;text-align:left;cursor:pointer;',
    'padding:10px 12px;margin:4px 0;border-radius:10px;background:rgba(255,255,255,.06);border:1px solid rgba(168,218,242,.16);font-size:16px;letter-spacing:.1em}',
    '#cmap .cm-list i{font-style:normal;color:#ffd98a;font-weight:700;width:2em}',
    '#cmap .cm-list em{margin-left:auto;font-style:normal;font-size:13px;opacity:.55}',
    '#cmap .cm-list em.on{opacity:1;color:#ff9ba4}',
    '#cmap .cm-toast{position:absolute;left:50%;bottom:44px;transform:translate(-50%,6px);padding:8px 16px;border-radius:999px;pointer-events:none;',
    'background:rgba(12,22,42,.9);border:1px solid rgba(168,218,242,.26);font-size:14px;letter-spacing:.1em;opacity:0;transition:opacity .3s,transform .3s;white-space:nowrap}',
    '#cmap .cm-toast.show{opacity:1;transform:translate(-50%,0)}',
    '#cmap .cm-story{position:absolute;left:24px;bottom:48px;max-width:300px;padding:12px 15px;border-radius:12px;pointer-events:none;',
    'background:linear-gradient(150deg,rgba(14,28,54,.92),rgba(9,18,36,.94));backdrop-filter:blur(10px);',
    'border:1px solid rgba(255,226,168,.32);box-shadow:0 12px 32px rgba(2,8,22,.48);',
    'opacity:0;transform:translateY(6px);transition:opacity .24s ease,transform .24s ease}',
    '#cmap .cm-story.show{opacity:1;transform:none}',
    '#cmap .cm-story b{display:block;font-size:14px;color:#ffe4a8;letter-spacing:.1em;margin-bottom:4px}',
    '#cmap .cm-story p{margin:0;font-size:12.5px;line-height:1.6;color:rgba(235,244,252,.86);letter-spacing:.04em}',
    '#cmap.cm-portrait .cm-panel{width:94vw;padding:10px 10px 8px}',
    '#cmap.cm-portrait svg{max-height:42vh}',
    '#cmap.cm-portrait .cm-tag,#cmap.cm-portrait .cm-stamp,#cmap.cm-portrait .cm-soon-l,#cmap.cm-portrait .cm-head span{display:none}',
    '#cmap.cm-portrait .cm-badge{display:inline}',
    '#cmap.cm-portrait .cm-list{display:block}'
  ].join('');

  global.mountSeaCampusMap = function (opts) {
    const chapters = opts.chapters || [];
    const onJump = opts.onJump || function () {};
    const getStampsArr = opts.getStampsArr || function () { return []; };
    const setPaused = opts.setPaused || function () {};

    const style = document.createElement('style');
    style.textContent = MAP_CSS;
    document.head.appendChild(style);

    const root = document.createElement('div');
    root.id = 'cmap';
    root.tabIndex = -1;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', '青岛山海校园地图');
    root.innerHTML =
      '<div class="cm-panel">' +
        '<div class="cm-head"><b>中国石油大学（华东）· 唐岛湾山海校园地图</b><span>惟真惟实 · 创造太阳 · 点击亮起的地标直接飞过去</span><button class="cm-x" aria-label="关闭">×</button></div>' +
        '<svg viewBox="' + VB_LAND + '" preserveAspectRatio="xMidYMid meet">' + buildDefs() + buildBaseSvg() + '<g class="cm-dyn"></g></svg>' +
        '<ol class="cm-list"></ol>' +
        '<p class="cm-foot">依珠山、面唐岛湾 · 悬停任意地标查看校园故事 · 点击亮起邮筒直达 3D 场景</p>' +
        '<div class="cm-story" aria-live="polite"><b></b><p></p></div>' +
        '<div class="cm-toast"></div>' +
      '</div>';

    document.body.appendChild(root);

    const svgEl = root.querySelector('svg');
    const listEl = root.querySelector('.cm-list');
    const toastEl = root.querySelector('.cm-toast');
    const storyEl = root.querySelector('.cm-story');
    const STORY_MAP = {
      prologue: ['00 · 听潮宿舍窗台', '推开面向唐岛湾的宿舍窗，月光海面与灯塔旋转光束陪伴入校第一夜。点击直达序章 3D 场景。'],
      gate: ['01 · 石大南门与太阳广场', '跨过金色「中国石油大学（华东）」牌匾、「惟真惟实」校训石与《创造太阳》，开启能源报国四年青春。'],
      playground: ['02 · 星夜操场', '午夜两点在银河流星雨与淡淡海风下走圈，点亮环跑道八盏深夜灯光。'],
      library: ['03 · 夜雨退台图书馆', '十月秋招海雾雨夜，撑伞护纸飞机掠过泛起水洼涟漪的书馆广场，静候破云晨光。'],
      rooftop: ['04 · 唐岛湾观海天台', '清晨 05:40 与毕业季暖光串灯一起俯瞰石大全景、黄海日出与回澜阁，寄出毕业纸飞机。'],
      '讲堂群': ['石大讲堂群', '红砖暖石古典柱廊与大型礼仪台阶，承载着开学典礼、学术讲座与毕业晚会的无数高光时刻。'],
      '荟萃餐厅': ['荟萃餐厅', '下课后奔向的烟火食堂，海风里飘着青岛鲜香与最踏实的大学滋味。'],
      '创造太阳广场': ['《创造太阳》精神图腾', '双臂托举金色旭日与大地书卷，象征中国石油大学（华东）「惟真惟实、能源报国」的精神灯塔。'],
      '抽油机广场': ['游梁式抽油机（磕头机）', '中国石油大学最具辨识度的硬核行业地标，红金游梁日夜点头抽采，铭记石油人的赤子初心。'],
      '海洋科创楼': ['海洋与能源科创楼', '面向唐岛湾的现代化玻璃实验群落，孕育着新能源、深海工程与人工智能的前沿探索。']
    };
    let toastT = 0, hideT = 0;

    const isOpen = function () { return root.classList.contains('show'); };

    function renderDynamic() {
      const avail = new Set(chapters.map(function (c) { return c.id; }));
      const allStamps = getStampsArr();
      const pinStamps = PINS.map(function (p) { return allStamps[STAMP_KEYS.indexOf(p.key)]; });
      const port = window.innerWidth < window.innerHeight;
      root.classList.toggle('cm-portrait', port);
      svgEl.setAttribute('viewBox', port ? VB_PORT : VB_LAND);

      const soonHtml = '<g class="cm-soons">' + SOON_SPOTS.map(function (sp) {
        const xy = proj(sp[1], sp[2]);
        return '<g class="cm-soon" data-soon="' + sp[0] + '" transform="translate(' + xy[0] + ',' + (xy[1] - sp[3]) + ')">' +
          '<rect x="-32" y="-36" width="64" height="44" fill="transparent"/>' +
          '<ellipse cx="0" cy="1" rx="9" ry="3.4" fill="rgba(16,28,48,.2)"/>' +
          '<path d="M -7 0 C -7 -9, -4 -15, 0 -15 C 4 -15, 7 -9, 7 0 Z" fill="rgba(246,238,219,.8)" stroke="' + INK + '" stroke-width="1.2" stroke-dasharray="2.5 2"/>' +
          '<text class="cm-soon-l" x="0" y="-21" text-anchor="middle">' + sp[0] + '</text></g>';
      }).join('') + '</g>';

      const routeD = buildRoutePath();
      const routeHtml = '<g class="cm-route-g">' +
        '<path id="cm-route" d="' + routeD + '" fill="none" stroke="rgba(16,28,48,.34)" stroke-width="5.5" stroke-linecap="round"/>' +
        '<path class="cm-route" d="' + routeD + '" fill="none" stroke="#fff8ec" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="1 9"/>' +
        '<g class="cm-plane"><path d="M 11 0 L -9 -7 L -4 0 L -9 7 Z" fill="#fff8ec" stroke="' + INK + '" stroke-width="1.3" stroke-linejoin="round"/><path d="M 11 0 L -4 0" stroke="' + INK + '" stroke-width=".9"/>' +
        '<animateMotion dur="18s" repeatCount="indefinite" rotate="auto"><mpath href="#cm-route"/></animateMotion></g></g>';

      const pinsHtml = '<g class="cm-pins">' + PINS.map(function (p, i) {
        const bp = pinBase(p), tp = pinTop(p), r = pinTagRect(p), st = pinStamps[i], ok = avail.has(p.ch);
        const on = st && !st.dim;
        return '<g class="cm-pin' + (ok ? '' : ' off') + '" data-ch="' + p.ch + '"' + (ok ? ' tabindex="0" role="button"' : '') + ' aria-label="' + p.no + ' ' + p.name + '">' +
          '<rect x="' + (Math.min(r.x, tp[0] - 16) - 6) + '" y="' + (r.y - 6) + '" width="' + (Math.max(r.x + r.w, tp[0] + 16) - Math.min(r.x, tp[0] - 16) + 12) + '" height="' + (bp[1] - r.y + 12) + '" fill="transparent"/>' +
          '<ellipse cx="' + bp[0] + '" cy="' + bp[1] + '" rx="11" ry="4" fill="rgba(16,28,48,.28)"/>' +
          '<line x1="' + bp[0] + '" y1="' + bp[1] + '" x2="' + tp[0] + '" y2="' + (tp[1] + 14) + '" stroke="' + INK + '" stroke-width="1.2" stroke-dasharray="2 2"/>' +
          '<g transform="translate(' + tp[0] + ',' + (tp[1] - 4) + ')">' + buildMailbox(on) + '</g>' +
          '<g class="cm-tag"><rect x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h + '" rx="13"/>' +
          '<text x="' + (r.x + 12) + '" y="' + (r.y + 18.5) + '"><tspan class="cm-no">' + p.no + '</tspan><tspan dx="6">' + p.name + '</tspan></text></g>' +
          '<g class="cm-badge"><circle cx="' + tp[0] + '" cy="' + (tp[1] - 34) + '" r="17"/><text x="' + tp[0] + '" y="' + (tp[1] - 26.5) + '" text-anchor="middle">' + p.no + '</text></g>' +
          '<g class="cm-stamp' + (on ? ' on' : '') + '" transform="translate(' + r.sx + ',' + r.sy + ') rotate(-14)"><circle r="14" class="cm-stamp-o"/><circle r="10.4" class="cm-stamp-i"/><text y="5" text-anchor="middle">' + (st ? st.label : '') + '</text></g></g>';
      }).join('') + '</g>';

      svgEl.querySelector('.cm-dyn').innerHTML = soonHtml + routeHtml + pinsHtml;
      listEl.innerHTML = PINS.map(function (p, i) {
        const st = pinStamps[i], on = st && !st.dim;
        return '<li><button data-ch="' + p.ch + '"' + (avail.has(p.ch) ? '' : ' disabled') + '><i>' + p.no + '</i><span>' + p.name + '</span><em class="' + (on ? 'on' : '') + '">' + (st ? st.label : '') + ' · ' + (on ? '已盖章' : '未盖章') + '</em></button></li>';
      }).join('');
    }

    function showToast(msg) {
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      clearTimeout(toastT);
      toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 1700);
    }

    function handleTarget(target) {
      if (!target) return;
      const soon = target.closest('[data-soon]');
      if (soon) { showToast('「' + soon.dataset.soon + '」海滨扩展场景筹备中'); return; }
      const pin = target.closest('[data-ch]');
      if (!pin || pin.classList.contains('off') || pin.disabled) return;
      const ch = chapters.find(function (c) { return c.id === pin.dataset.ch; });
      if (ch) {
        if (global.TideSFX) global.TideSFX.mapFlyTo();
        close(true);
        onJump(ch.beatBase);
      }
    }

    function open() {
      if (isOpen()) return;
      clearTimeout(hideT);
      renderDynamic();
      setPaused(true);
      if (global.TideSFX) global.TideSFX.panelOpen();
      root.classList.add('show');
      root.offsetWidth;
      root.classList.add('in');
      root.focus({ preventScroll: true });
    }

    function close(silent) {
      if (!isOpen()) return;
      setPaused(false);
      if (!silent && global.TideSFX) global.TideSFX.panelClose();
      root.classList.remove('in');
      clearTimeout(hideT);
      hideT = setTimeout(function () { root.classList.remove('show'); }, 350);
    }

    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'keyup'].forEach(function (ev) {
      root.addEventListener(ev, function (e) { e.stopPropagation(); });
    });
    root.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Escape') { close(); return; }
      if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.cm-pin')) {
        e.preventDefault();
        handleTarget(e.target);
      }
    });
    root.addEventListener('click', function (e) {
      if (e.target === root || e.target.closest('.cm-x')) { close(); return; }
      handleTarget(e.target);
    });
    svgEl.addEventListener('pointerover', function (e) {
      const hit = e.target.closest && e.target.closest('[data-ch],[data-soon]');
      if (!hit || !storyEl) return;
      const key = hit.dataset.ch || hit.dataset.soon;
      const info = STORY_MAP[key];
      if (!info) return;
      storyEl.querySelector('b').textContent = info[0];
      storyEl.querySelector('p').textContent = info[1];
      storyEl.classList.add('show');
      if (global.TideSFX) global.TideSFX.uiHover();
    });
    svgEl.addEventListener('pointerout', function (e) {
      if (!storyEl) return;
      const rel = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-ch],[data-soon]');
      if (!rel) storyEl.classList.remove('show');
    });
    window.addEventListener('keydown', function (e) {
      if (e.target && e.target.closest && e.target.closest('input,textarea,[contenteditable="true"]')) return;
      if (e.key === 'Escape' && isOpen()) { close(); return; }
      if (e.code === 'KeyM' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        isOpen() ? close() : open();
      }
    });
    window.addEventListener('resize', function () { if (isOpen()) renderDynamic(); });
    ['mapBtn', 'startMapBtn', 'cardMapBtn'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', open);
    });

    return { open: open, close: close, isOpen: isOpen };
  };
})(window);
