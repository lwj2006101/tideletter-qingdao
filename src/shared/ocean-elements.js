/**
 * 潮汐来信 · TideLetter (中国石油大学（华东）· 唐岛湾电影级精雕版)
 * 高精细度青岛山海 3D 视觉资产与定制着色器库 (src/shared/ocean-elements.js)
 *
 * 电影级全面美化升级：
 *  1. createOceanSurface     — 新海诚风格双层波光海面着色器（横向断续金银反光带 + 钻石星闪 + 天光菲涅尔 + 岸线蕾丝白沫）
 *  2. createAnimeClouds      — 3D 绘本感立体积云群（定制受光/背光双色云朵着色器，奶油金顶 + 丁香紫影 + 逆光银边）
 *  3. createCoastalLighthouse — 精雕小青岛红白灯塔（拱门台阶 + 8柱灯笼窗格 + 旋转菲涅尔内芯 + 软边缘体积光束 + 海面灯柱倒影）
 *  4. createSeagullFlock     — 振翅盘旋海鸥群（白翼灰尖 + 自然滑翔/拍翅节奏）
 *  5. createZhanqiaoPier     — 飞檐翘角八角回澜阁与唐岛湾栈桥（曲弧飞檐 + 金脊屋顶 + 朱红廊柱 + 桥灯水面倒影）
 *  6. createSailboats        — 弧形流线帆船群（鼓风白帆 + 桅杆 + 船尾浪迹）
 *  7. createConchShellProp   — 序章书桌珠光海螺 + 迷你青铜《创造太阳》桌面纪念摆件
 *  8. createGraduateFigure   — 动漫电影感 3D 观海毕业背影（立体风衣 + 逆光发冠金边 + 7缕飘逸长发 + 顶点波浪柔布红围巾）
 */
(function (global) {
  'use strict';

  /**
   * 生成 256×256 无缝平铺各向异性海浪与浪沫噪声纹理（零正弦条纹、零网格接缝）
   *   R: 宽幅涌浪起伏高度（各向异性平滑 C2 噪声）
   *   G: 中频液态波纹折射细节（双层域偏移噪声）
   *   B: 有机蕾丝白沫网纹（周期倒置 Worley 细胞脊）
   *   A: 高频碎钻星闪微面（新海诚波光星芒专用）
   */
  let _cachedOceanWaveTex = null;
  function getSeamlessOceanWaveTexture(THREE) {
    if (_cachedOceanWaveTex) return _cachedOceanWaveTex;
    const N = 256;
    const data = new Uint8Array(N * N * 4);

    function hash2(ix, iy, px, py, seed) {
      const x = ((ix % px) + px) % px;
      const y = ((iy % py) + py) % py;
      let h = Math.imul(x * 374761393 + y * 668265263 + seed * 1442695041, 1274126177);
      h = (h ^ (h >>> 16)) >>> 0;
      return (h & 65535) / 65535;
    }

    function anisoNoise(u, v, fx, fy, seed) {
      const x = u * fx, y = v * fy;
      const ix = Math.floor(x), iy = Math.floor(y);
      const tx = x - ix, ty = y - iy;
      const ux = tx * tx * tx * (tx * (tx * 6 - 15) + 10);
      const uy = ty * ty * ty * (ty * (ty * 6 - 15) + 10);
      const a = hash2(ix, iy, fx, fy, seed);
      const b = hash2(ix + 1, iy, fx, fy, seed);
      const c = hash2(ix, iy + 1, fx, fy, seed);
      const d = hash2(ix + 1, iy + 1, fx, fy, seed);
      return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy;
    }

    function foamWeb(u, v, fx, fy, seed) {
      const x = u * fx, y = v * fy;
      const ix = Math.floor(x), iy = Math.floor(y);
      let d1 = 9.0, d2 = 9.0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const cx = ix + dx, cy = iy + dy;
          const px = cx + 0.14 + 0.72 * hash2(cx, cy, fx, fy, seed);
          const py = cy + 0.14 + 0.72 * hash2(cx, cy, fx, fy, seed + 59);
          const rx = px - x, ry = py - y;
          const d = Math.sqrt(rx * rx + ry * ry);
          if (d < d1) { d2 = d1; d1 = d; }
          else if (d < d2) { d2 = d; }
        }
      }
      // Crisp lacy foam edge along Worley cell boundaries
      const edge = Math.max(0, 1.0 - (d2 - d1) * 3.1);
      return edge * edge;
    }

    for (let j = 0; j < N; j++) {
      const v = j / N;
      for (let i = 0; i < N; i++) {
        const u = i / N;
        const warpU = (anisoNoise(u, v, 3, 5, 17) - 0.5) * 0.08;
        const warpV = (anisoNoise(u, v, 4, 6, 31) - 0.5) * 0.06;

        // R: broad painterly rolling swell (stretched horizontally)
        const rVal =
          anisoNoise(u + warpU, v + warpV, 4, 8, 101) * 0.56 +
          anisoNoise(u - warpU * 0.5, v + warpV, 8, 16, 137) * 0.30 +
          anisoNoise(u, v, 16, 28, 179) * 0.14;

        // G: liquid medium-scale organic wave facets
        const gVal =
          anisoNoise(u + warpU * 0.6, v - warpV * 0.8, 7, 14, 211) * 0.50 +
          anisoNoise(u, v, 14, 28, 251) * 0.32 +
          anisoNoise(u, v, 28, 48, 293) * 0.18;

        // B: delicate bubbly foam lace web
        const bVal =
          foamWeb(u + warpU * 0.5, v + warpV * 0.5, 6, 10, 331) * 0.62 +
          foamWeb(u, v, 12, 18, 389) * 0.38;

        // A: sharp micro-sparkle facet mask for Makoto Shinkai kira-kira glints
        const aVal =
          anisoNoise(u, v, 18, 34, 419) * 0.55 +
          anisoNoise(u + 0.17, v + 0.31, 36, 64, 463) * 0.45;

        const idx = (j * N + i) * 4;
        data[idx] = Math.min(255, Math.max(0, Math.round(rVal * 255)));
        data[idx + 1] = Math.min(255, Math.max(0, Math.round(gVal * 255)));
        data[idx + 2] = Math.min(255, Math.max(0, Math.round(bVal * 255)));
        data[idx + 3] = Math.min(255, Math.max(0, Math.round(aVal * 255)));
      }
    }

    const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    _cachedOceanWaveTex = tex;
    return tex;
  }

  /**
   * 新海诚 / 吉卜力电影级宝石海面着色器（6 层光学水体）
   *  1. 三层异向漂移无缝波纹法线（彻底消除正弦条纹与远景锯齿噪点）
   *  2. Beer-Lambert 深海靛蓝 → 蔚蓝 → 浅滩翡翠青水体渐变 + 波峰次表面碧透散射
   *  3. 物理 Schlick 菲涅尔 + 随方位角渐变的晴空/晨霞双色天光倒影
   *  4. 经典新海诚碎金/银月光带 + 横向断续水彩高光笔触 + 钻石星芒闪烁
   *  5. 仅贴合真实花岗岩海堤边缘的有机 Worley 蕾丝浪沫（杜绝大块粉白条纹）
   *  6. 远海柔和水彩天际线融雾
   */
  function createOceanSurface(THREE, opts) {
    const o = Object.assign({
      width: 1600,
      depth: 760,
      segX: 96,
      segZ: 72,
      deepColor: '#0e3a6e',
      midColor: '#1b6fa4',
      shallowColor: '#2eaab8',
      subsurfaceColor: '#4ed8d4',
      foamColor: '#fffaf4',
      specColor: '#fff2cc',
      skyTint: '#8cb8e8',
      sunReflectColor: '#ffc898',
      fogColor: '#d9b4ca',
      fogNear: 460,
      fogFar: 920,
      sunDir: new THREE.Vector3(0.45, 0.16, -0.88),
      waveAmp: 0.36,
      waveSpeed: 0.92,
      specStrength: 1.25,
      shoreZ: -206,
      shoreBand: 16,
      opacity: 0.99
    }, opts || {});

    const geo = new THREE.PlaneGeometry(o.width, o.depth, o.segX, o.segZ);
    geo.rotateX(-Math.PI / 2);
    const waveTex = getSeamlessOceanWaveTexture(THREE);

    const uniforms = {
      tWave: { value: waveTex },
      uTime: { value: 0 },
      uWaveAmp: { value: o.waveAmp },
      uWaveSpeed: { value: o.waveSpeed },
      uSunDir: { value: o.sunDir.clone().normalize() },
      uDeep: { value: new THREE.Color(o.deepColor) },
      uMid: { value: new THREE.Color(o.midColor) },
      uShallow: { value: new THREE.Color(o.shallowColor) },
      uSubsurface: { value: new THREE.Color(o.subsurfaceColor) },
      uFoam: { value: new THREE.Color(o.foamColor) },
      uSpec: { value: new THREE.Color(o.specColor) },
      uSkyTint: { value: new THREE.Color(o.skyTint) },
      uSunRefl: { value: new THREE.Color(o.sunReflectColor) },
      uFog: { value: new THREE.Color(o.fogColor) },
      uFogRange: { value: new THREE.Vector2(o.fogNear, o.fogFar) },
      uSpecStrength: { value: o.specStrength },
      uShoreZ: { value: o.shoreZ },
      uShoreBand: { value: o.shoreBand },
      uOpacity: { value: o.opacity },
      uWindBoost: { value: 0 }
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      transparent: o.opacity < 0.999,
      fog: false,
      vertexShader: [
        'uniform float uTime, uWaveAmp, uWaveSpeed, uWindBoost, uShoreZ;',
        'varying vec3 vWorldPos;',
        'varying float vCrest;',
        'void main() {',
        '  vec4 world = modelMatrix * vec4(position, 1.0);',
        '  float t = uTime * uWaveSpeed;',
        '  // Dampen vertex heave smoothly right against the granite seawall so water never clips land',
        '  float openSea = smoothstep(0.0, 26.0, max(0.0, uShoreZ - world.z));',
        '  float amp = uWaveAmp * (1.0 + uWindBoost * 0.75) * mix(0.18, 1.0, openSea);',
        '  float w1 = sin(world.x * 0.022 + world.z * 0.044 + t * 1.05);',
        '  float w2 = cos(world.x * 0.041 - world.z * 0.036 + t * 0.82);',
        '  float w3 = sin(world.z * 0.088 + t * 1.38 + sin(world.x * 0.019) * 1.6);',
        '  float swell = w1 * 0.48 + w2 * 0.30 + w3 * 0.22;',
        '  world.y += swell * amp;',
        '  vWorldPos = world.xyz;',
        '  vCrest = swell;',
        '  gl_Position = projectionMatrix * viewMatrix * world;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D tWave;',
        'uniform float uTime, uWaveSpeed, uSpecStrength, uShoreZ, uShoreBand, uOpacity, uWindBoost;',
        'uniform vec3 uSunDir, uDeep, uMid, uShallow, uSubsurface, uFoam, uSpec, uSkyTint, uSunRefl, uFog;',
        'uniform vec2 uFogRange;',
        'varying vec3 vWorldPos;',
        'varying float vCrest;',
        '',
        'vec4 sampleWaves(vec2 p, float t) {',
        '  vec2 uv1 = vec2(p.x * 0.0062 + t * 0.008, p.y * 0.0135 + t * 0.014);',
        '  vec2 uv2 = vec2(p.x * 0.0145 - t * 0.007, p.y * 0.0310 - t * 0.010);',
        '  vec2 uv3 = vec2(p.x * 0.0340 + t * 0.011, p.y * 0.0720 + t * 0.018);',
        '  vec4 a = texture2D(tWave, uv1);',
        '  vec4 b = texture2D(tWave, uv2);',
        '  vec4 c = texture2D(tWave, uv3);',
        '  float h = a.r * 0.50 + b.g * 0.34 + c.a * 0.16;',
        '  float foam = a.b * 0.55 + b.b * 0.45;',
        '  float spark = b.a * c.a;',
        '  return vec4(h, foam, spark, a.r);',
        '}',
        '',
        'void main() {',
        '  vec3 toCam = cameraPosition - vWorldPos;',
        '  float dist = length(toCam);',
        '  vec3 viewDir = toCam / max(dist, 0.001);',
        '  float t = uTime * uWaveSpeed;',
        '',
        '  // 1. Multi-scale organic finite-difference wave normal with distance anti-aliasing',
        '  float eps = mix(1.4, 5.2, smoothstep(80.0, 680.0, dist));',
        '  vec4 wC = sampleWaves(vWorldPos.xz, t);',
        '  vec4 wX = sampleWaves(vWorldPos.xz + vec2(eps, 0.0), t);',
        '  vec4 wZ = sampleWaves(vWorldPos.xz + vec2(0.0, eps), t);',
        '  float bump = mix(0.62, 0.24, smoothstep(140.0, 740.0, dist)) * (1.0 + uWindBoost * 0.38);',
        '  float dHx = (wX.x - wC.x) * bump * 4.4;',
        '  float dHz = (wZ.x - wC.x) * bump * 5.8;',
        '  vec3 N = normalize(vec3(-dHx, 1.0, -dHz));',
        '',
        '  // 2. Rich Qingdao Jewel Optical Depth (turquoise shallows -> vibrant cerulean -> deep sapphire open bay)',
        '  float distShore = max(0.0, uShoreZ - vWorldPos.z);',
        '  float shallowK = exp(-distShore / max(uShoreBand * 2.6, 12.0));',
        '  float midDepth = smoothstep(0.0, 290.0, distShore);',
        '  float waveTone = clamp(wC.x * 0.74 + (vCrest * 0.5 + 0.5) * 0.26, 0.0, 1.0);',
        '  vec3 waterBody = mix(uMid, uDeep, smoothstep(0.10, 0.90, midDepth));',
        '  waterBody = mix(waterBody, uShallow, clamp(shallowK * 0.85 + waveTone * 0.14, 0.0, 0.90));',
        '',
        '  // Subsurface emerald-turquoise glow shining through sunlit wave crests (Ghibli / Shinkai jewel water)',
        '  vec2 viewH = normalize(vWorldPos.xz - cameraPosition.xz);',
        '  vec2 sunH = normalize(uSunDir.xz + vec2(1e-4));',
        '  float sunAlign = max(dot(viewH, sunH), 0.0);',
        '  float sss = smoothstep(0.44, 0.84, wC.x + vCrest * 0.20) * (0.36 + 0.64 * pow(sunAlign, 1.6));',
        '  waterBody = mix(waterBody, uSubsurface, clamp(sss * 0.42, 0.0, 0.45));',
        '',
        '  // Crisp Makoto Shinkai painterly gouache wave-trough shading (gives vivid wave readability at distance)',
        '  float troughShade = smoothstep(0.18, 0.72, wC.x + dHz * 0.22);',
        '  waterBody *= mix(0.68, 1.15, troughShade);',
        '',
        '  // 3. Grazing-Aware Fresnel + Chromatic Sky / Sunrise Reflection (preserves rich sapphire water body!)',
        '  float ndv = max(dot(N, viewDir), 0.0);',
        '  float fresnel = clamp(0.03 + 0.27 * pow(1.0 - ndv, 4.8), 0.03, 0.29);',
        '  float sunAzSoft = pow(sunAlign, 2.4);',
        '  float cloudBand = smoothstep(0.36, 0.76, wC.w + N.x * 0.30);',
        '  vec3 reflSky = mix(uSkyTint, uSunRefl, clamp(sunAzSoft * 0.88 + cloudBand * 0.16 * sunAzSoft, 0.0, 1.0));',
        '  vec3 col = mix(waterBody, reflSky, fresnel);',
        '',
        '  // Subtle cool-aqua wave-crest highlights across the blue bay outside the golden sunpath',
        '  float coolGlint = smoothstep(0.66, 0.89, wC.x + dHz * 0.42) * (1.0 - pow(sunAlign, 5.0)) * 0.22;',
        '  col += mix(uSubsurface, uFoam, 0.55) * coolGlint;',
        '',
        '  // 4. Focused Makoto Shinkai Kira-Kira Liquid-Gold Sun/Moon Path (dramatic contrast vs deep blue sea!)',
        '  vec3 sunLow = normalize(vec3(uSunDir.x, max(0.08, uSunDir.y * 0.68), uSunDir.z));',
        '  vec3 R = reflect(-viewDir, N);',
        '  float rdS = max(dot(R, sunLow), 0.0);',
        '  float sunCone = pow(sunAlign, 5.0);',
        '  float sunCore = pow(sunAlign, 18.0);',
        '  float broadGlow = pow(rdS, 18.0) * 0.34 * sunCone;',
        '  // Crisp horizontal broken liquid-gold anime brush strokes dancing inside the sun column',
        '  float strokeSpec = smoothstep(0.92, 0.992, rdS) * sunCone * 1.35;',
        '  float facetBrush = smoothstep(0.48, 0.80, wC.x + dHz * 0.60) * sunCore * 1.40;',
        '  // Pinpoint twinkling diamond star-glints strictly along sunlit ripples',
        '  float diamond = pow(rdS, 160.0) * sunCone * 2.2 + smoothstep(0.44, 0.80, wC.z) * pow(sunAlign, 7.0) * 1.15;',
        '  col += uSpec * (broadGlow + strokeSpec + facetBrush + diamond) * uSpecStrength;',
        '',
        '  // 5. Crisp Organic Lacy Foam ONLY right along the real granite seawall + subtle wind whitecaps',
        '  float shoreEdge = 1.0 - smoothstep(0.0, uShoreBand, distShore);',
        '  float surfRoll = smoothstep(0.32, 0.84, sin(distShore * 0.48 - t * 1.55 + wC.w * 4.2) * 0.5 + 0.5);',
        '  float shoreFoam = shoreEdge * smoothstep(0.20, 0.72, wC.y * 0.9 + surfRoll * 0.44) * 0.80;',
        '  float wallContact = (1.0 - smoothstep(0.0, 3.6, distShore)) * (0.55 + 0.45 * wC.y);',
        '  float crestSpray = smoothstep(0.76 - uWindBoost * 0.14, 0.93, wC.x + wC.y * 0.24) * (0.10 + uWindBoost * 0.34);',
        '  col = mix(col, uFoam, clamp(shoreFoam + wallContact * 0.70 + crestSpray, 0.0, 0.88));',
        '',
        '  // 6. Clean Ocean-Tinted Horizon Blend (never muddy grey — deep cerulean melting gently into golden dawn)',
        '  float fogF = smoothstep(uFogRange.x, uFogRange.y, dist);',
        '  vec3 horizFog = mix(uFog, uSunRefl, pow(sunAlign, 2.2) * 0.68);',
        '  col = mix(col, horizFog, fogF * 0.60);',
        '',
        '  gl_FragColor = vec4(col, uOpacity);',
        '  #include <colorspace_fragment>',
        '}'
      ].join('\n')
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = -2;
    mesh.frustumCulled = false;

    return {
      mesh: mesh,
      uniforms: uniforms,
      setWind: function (w) { uniforms.uWindBoost.value = Math.max(0, Math.min(1, w)); },
      update: function (dt) { uniforms.uTime.value += dt; }
    };
  }

  /**
   * 生成 256×256 无缝平铺程序化云朵噪声纹理（R: 周期性平滑 FBM，G: 周期性 Worley 蓬松云朵隆起，B: 细羽卷云纹理）
   * 硬件双线性采样彻底消除任何网格块或矩形接缝，编译耗时 <20ms，呈现纯正新海诚手绘积云质感！
   */
  let _cachedCloudNoiseTex = null;
  function getSeamlessCloudNoiseTexture(THREE) {
    if (_cachedCloudNoiseTex) return _cachedCloudNoiseTex;
    const N = 256;
    const data = new Uint8Array(N * N * 4);

    function hash2(ix, iy, period, seed) {
      const x = ((ix % period) + period) % period;
      const y = ((iy % period) + period) % period;
      let h = Math.imul(x * 374761393 + y * 668265263 + seed * 1442695041, 1274126177);
      h = (h ^ (h >>> 16)) >>> 0;
      return (h & 65535) / 65535;
    }

    function periodicSmoothNoise(u, v, freq, seed) {
      const x = u * freq, y = v * freq;
      const ix = Math.floor(x), iy = Math.floor(y);
      const fx = x - ix, fy = y - iy;
      // C2 quintic smoothstep — zero derivative discontinuities anywhere
      const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
      const uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
      const a = hash2(ix, iy, freq, seed);
      const b = hash2(ix + 1, iy, freq, seed);
      const c = hash2(ix, iy + 1, freq, seed);
      const d = hash2(ix + 1, iy + 1, freq, seed);
      return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy;
    }

    function periodicWorleyBillow(u, v, freq, seed) {
      const x = u * freq, y = v * freq;
      const ix = Math.floor(x), iy = Math.floor(y);
      let minD2 = 9.0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const cx = ix + dx, cy = iy + dy;
          const px = cx + 0.15 + 0.7 * hash2(cx, cy, freq, seed);
          const py = cy + 0.15 + 0.7 * hash2(cx, cy, freq, seed + 71);
          const rx = px - x, ry = py - y;
          const d2 = rx * rx + ry * ry;
          if (d2 < minD2) minD2 = d2;
        }
      }
      return Math.max(0, 1.0 - Math.sqrt(minD2) * 1.05);
    }

    for (let j = 0; j < N; j++) {
      const v = j / N;
      for (let i = 0; i < N; i++) {
        const u = i / N;
        // R: 4-octave periodic C2 smooth FBM
        const rVal =
          periodicSmoothNoise(u, v, 4, 11) * 0.50 +
          periodicSmoothNoise(u, v, 8, 23) * 0.28 +
          periodicSmoothNoise(u, v, 16, 37) * 0.14 +
          periodicSmoothNoise(u, v, 32, 53) * 0.08;

        // G: 3-octave periodic inverted Worley cauliflower cloud billows
        const gVal =
          periodicWorleyBillow(u, v, 5, 101) * 0.56 +
          periodicWorleyBillow(u, v, 10, 131) * 0.30 +
          periodicWorleyBillow(u, v, 20, 173) * 0.14;

        // B: Fine feathery cirrus detail
        const bVal =
          periodicSmoothNoise(u, v, 6, 211) * 0.55 +
          periodicSmoothNoise(u, v, 14, 241) * 0.30 +
          periodicSmoothNoise(u, v, 28, 277) * 0.15;

        const idx = (j * N + i) * 4;
        data[idx] = Math.min(255, Math.max(0, Math.round(rVal * 255)));
        data[idx + 1] = Math.min(255, Math.max(0, Math.round(gVal * 255)));
        data[idx + 2] = Math.min(255, Math.max(0, Math.round(bVal * 255)));
        data[idx + 3] = 255;
      }
    }

    const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    _cachedCloudNoiseTex = tex;
    return tex;
  }

  /**
   * 3D 新海诚风格绘本积云与高空卷云层（无缝 Perlin+Worley 硬件纹理采样 + 方向导数体积明暗 + 逆光金边 + 羽毛高空卷云）
   */
  function createAnimeClouds(THREE, rng, opts) {
    const o = Object.assign({
      sun2D: [0.55, 0.78],
      litColor: '#fff6e4',
      midColor: '#f6bfb8',
      shadeColor: '#7f72a8',
      rimColor: '#ffe7b6',
      cirrusColor: '#ffdcc4',
      zBase: -410,
      yBase: 54,
      spanX: 680,
      heightY: 145,
      driftSpeed: 0.012,
      opacity: 0.90,
      cirrusOpacity: 0.42
    }, opts || {});

    const group = new THREE.Group();
    const noiseTex = getSeamlessCloudNoiseTexture(THREE);

    const cloudFrag = [
      'uniform sampler2D tNoise;',
      'uniform float uTime, uOpacity, uSeed;',
      'uniform vec2 uSun2D;',
      'uniform vec3 uLit, uMid, uShade, uRim;',
      'varying vec2 vUv;',
      'float sampleCloud(vec2 uv, float t, float seed){',
      '  // Sculpted Makoto Shinkai cumulus banks flanking left & right horizon, keeping upper-center serene',
      '  float dL1 = 1.0 - length((uv - vec2(0.19, 0.27)) * vec2(3.4, 2.5));',
      '  float dL2 = 1.0 - length((uv - vec2(0.10, 0.21)) * vec2(4.2, 3.2));',
      '  float dL3 = 1.0 - length((uv - vec2(0.28, 0.19)) * vec2(4.4, 3.6));',
      '  float dR1 = 1.0 - length((uv - vec2(0.81, 0.28)) * vec2(3.3, 2.4));',
      '  float dR2 = 1.0 - length((uv - vec2(0.71, 0.20)) * vec2(4.3, 3.5));',
      '  float dR3 = 1.0 - length((uv - vec2(0.90, 0.21)) * vec2(4.4, 3.3));',
      '  float dMid = 1.0 - length((uv - vec2(0.51, 0.13)) * vec2(3.5, 5.2));',
      '  float env = max(max(max(dL1, dL2), max(dL3, dMid)), max(max(dR1, dR2), dR3));',
      '  // Smooth elliptical margin fade well inside UV bounds -> zero visible quad edges',
      '  float flatBase = smoothstep(0.06, 0.22, uv.y);',
      '  float topFade = smoothstep(0.92, 0.64, uv.y);',
      '  float sideFade = smoothstep(0.03, 0.15, uv.x) * smoothstep(0.97, 0.85, uv.x);',
      '  vec2 uv1 = vec2(uv.x * 1.45 + t * 0.045 + seed * 0.19, uv.y * 1.15 + seed * 0.11);',
      '  vec2 uv2 = vec2(uv.x * 3.10 - t * 0.025 + seed * 0.37, uv.y * 2.40 + seed * 0.29);',
      '  vec3 n1 = texture2D(tNoise, uv1).rgb;',
      '  vec3 n2 = texture2D(tNoise, uv2).rgb;',
      '  float billow = n1.r * 0.42 + n1.g * 0.34 + n2.g * 0.16 + n2.r * 0.08;',
      '  return (env + (billow - 0.47) * 0.78) * flatBase * topFade * sideFade;',
      '}',
      'void main(){',
      '  float f = sampleCloud(vUv, uTime, uSeed);',
      '  float alpha = smoothstep(0.14, 0.35, f);',
      '  if(alpha < 0.008) discard;',
      '  vec2 sOff = normalize(uSun2D) * vec2(0.015, 0.028);',
      '  float fSun = sampleCloud(vUv + sOff, uTime, uSeed);',
      '  float diff = clamp((f - fSun) * 3.6 + 0.40, 0.0, 1.0);',
      '  float heightLit = smoothstep(0.10, 0.56, vUv.y);',
      '  float lit = clamp(diff * 0.60 + heightLit * 0.54, 0.0, 1.0);',
      '  float cel = floor(lit * 5.0 + 0.5) / 5.0;',
      '  lit = mix(lit, cel, 0.18);',
      '  vec3 col = mix(uShade, uMid, smoothstep(0.14, 0.56, lit));',
      '  col = mix(col, uLit, smoothstep(0.52, 0.88, lit));',
      '  float rim = smoothstep(0.12, 0.32, f) * (1.0 - smoothstep(0.34, 0.64, f)) * smoothstep(0.16, 0.52, vUv.y);',
      '  col += uRim * rim * 0.56;',
      '  float baseSoft = smoothstep(0.06, 0.25, vUv.y);',
      '  gl_FragColor = vec4(col, alpha * uOpacity * mix(0.42, 1.0, baseSoft));',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n');

    const cirrusFrag = [
      'uniform sampler2D tNoise;',
      'uniform float uTime, uOpacity;',
      'uniform vec3 uCol, uRim;',
      'varying vec2 vUv;',
      'void main(){',
      '  vec2 p1 = vec2(vUv.x * 0.85 + vUv.y * 0.35 + uTime * 0.03, vUv.y * 2.6 - vUv.x * 0.55);',
      '  vec2 p2 = vec2(vUv.x * 1.9 - uTime * 0.015, vUv.y * 5.2 - vUv.x * 1.1);',
      '  float w = texture2D(tNoise, p1).b;',
      '  float detail = texture2D(tNoise, p2 + vec2(w * 0.25, 0.0)).r;',
      '  float mask = smoothstep(0.46, 0.78, w * 0.62 + detail * 0.48);',
      '  float env = smoothstep(0.05, 0.25, vUv.x) * smoothstep(0.95, 0.75, vUv.x)',
      '            * smoothstep(0.08, 0.38, vUv.y) * smoothstep(0.95, 0.60, vUv.y);',
      '  float a = mask * env * uOpacity;',
      '  if(a < 0.006) discard;',
      '  vec3 col = mix(uCol, uRim, smoothstep(0.42, 0.80, detail));',
      '  gl_FragColor = vec4(col, a);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n');

    const vert = [
      'varying vec2 vUv;',
      'void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
    ].join('\n');

    const uniformsList = [];

    const backUniforms = {
      tNoise: { value: noiseTex },
      uTime: { value: 0 },
      uOpacity: { value: o.opacity * 0.76 },
      uSeed: { value: 1.7 + rng() * 2.0 },
      uSun2D: { value: new THREE.Vector2(o.sun2D[0], o.sun2D[1]) },
      uLit: { value: new THREE.Color(o.litColor) },
      uMid: { value: new THREE.Color(o.midColor) },
      uShade: { value: new THREE.Color(o.shadeColor) },
      uRim: { value: new THREE.Color(o.rimColor) }
    };
    const backMat = new THREE.ShaderMaterial({
      uniforms: backUniforms, vertexShader: vert, fragmentShader: cloudFrag,
      transparent: true, depthWrite: false, fog: false
    });
    const backPlane = new THREE.Mesh(new THREE.PlaneGeometry(o.spanX * 1.15, o.heightY * 1.12), backMat);
    backPlane.position.set(0, o.yBase + o.heightY * 0.56, o.zBase - 42);
    backPlane.renderOrder = -8;
    group.add(backPlane);
    uniformsList.push(backUniforms);

    const frontUniforms = {
      tNoise: { value: noiseTex },
      uTime: { value: 0 },
      uOpacity: { value: o.opacity },
      uSeed: { value: 5.3 + rng() * 2.0 },
      uSun2D: { value: new THREE.Vector2(o.sun2D[0], o.sun2D[1]) },
      uLit: { value: new THREE.Color(o.litColor) },
      uMid: { value: new THREE.Color(o.midColor) },
      uShade: { value: new THREE.Color(o.shadeColor) },
      uRim: { value: new THREE.Color(o.rimColor) }
    };
    const frontMat = new THREE.ShaderMaterial({
      uniforms: frontUniforms, vertexShader: vert, fragmentShader: cloudFrag,
      transparent: true, depthWrite: false, fog: false
    });
    const frontPlane = new THREE.Mesh(new THREE.PlaneGeometry(o.spanX, o.heightY), frontMat);
    frontPlane.position.set(0, o.yBase + o.heightY * 0.5, o.zBase);
    frontPlane.renderOrder = -7;
    group.add(frontPlane);
    uniformsList.push(frontUniforms);

    const cirrusUniforms = {
      tNoise: { value: noiseTex },
      uTime: { value: 0 },
      uOpacity: { value: o.cirrusOpacity },
      uCol: { value: new THREE.Color(o.cirrusColor) },
      uRim: { value: new THREE.Color(o.litColor) }
    };
    const cirrusMat = new THREE.ShaderMaterial({
      uniforms: cirrusUniforms, vertexShader: vert, fragmentShader: cirrusFrag,
      transparent: true, depthWrite: false, fog: false
    });
    const cirrusPlane = new THREE.Mesh(new THREE.PlaneGeometry(o.spanX * 1.25, o.heightY * 0.72), cirrusMat);
    cirrusPlane.position.set(0, o.yBase + o.heightY * 0.76, o.zBase - 24);
    cirrusPlane.renderOrder = -9;
    group.add(cirrusPlane);
    uniformsList.push(cirrusUniforms);

    return {
      group: group,
      uniforms: frontUniforms,
      update: function (dt) {
        const step = dt * o.driftSpeed;
        for (let i = 0; i < uniformsList.length; i++) {
          uniformsList[i].uTime.value += step * (i === 2 ? 1.4 : i === 0 ? 0.65 : 1.0);
        }
      }
    };
  }

  function createCoastalLighthouse(THREE, makeToon, makeGlowSprite, opts) {
    const o = Object.assign({
      scale: 1.0,
      beamLength: 62,
      beamRadius: 8.5,
      beamOpacity: 0.26,
      spinSpeed: 0.42,
      beaconColor: '#ffe7a6'
    }, opts || {});

    const group = new THREE.Group();

    const rockMat = makeToon('#4e596e', { emissive: '#1e2438', emissiveIntensity: 0.25 });
    const stoneMat = makeToon('#dad2c8', { emissive: '#383440', emissiveIntensity: 0.16 });
    const rocks = [
      [0, 0.7, 0, 5.6, 2.1, 4.8],
      [-3.7, 0.4, 1.4, 3.2, 1.35, 2.9],
      [3.5, 0.35, -1.1, 3.0, 1.25, 3.1],
      [0.8, 0.2, 3.4, 2.6, 1.0, 2.3],
      [-1.8, 0.25, -3.2, 2.7, 1.1, 2.4]
    ];
    rocks.forEach(function (r) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), rockMat);
      m.position.set(r[0], r[1], r[2]);
      m.scale.set(r[3], r[4], r[5]);
      group.add(m);
    });

    const seawall = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 1.2, 8), stoneMat);
    seawall.position.y = 2.1;
    group.add(seawall);

    const whiteMat = makeToon('#faf5ea', { emissive: '#443c4c', emissiveIntensity: 0.18 });
    const redMat = makeToon('#cc484a', { emissive: '#521c24', emissiveIntensity: 0.22 });
    const darkMat = makeToon('#252a40');

    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.75, 2.4, 16), whiteMat);
    base.position.y = 3.5;
    group.add(base);

    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.65, 0.35), redMat);
    doorFrame.position.set(0, 3.3, 2.45);
    group.add(doorFrame);
    const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.8), new THREE.MeshBasicMaterial({ color: '#ffd996' }));
    doorGlow.position.set(0, 3.55, 2.64);
    group.add(doorGlow);

    const segs = [
      [4.7, 2.25, 2.00, 2.7, whiteMat],
      [7.4, 2.00, 1.76, 2.7, redMat],
      [10.1, 1.76, 1.54, 2.7, whiteMat],
      [12.8, 1.54, 1.35, 2.6, redMat],
      [15.4, 1.35, 1.24, 2.0, whiteMat]
    ];
    segs.forEach(function (s, idx) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(s[2], s[1], s[3], 16), s[4]);
      m.position.y = s[0] + s[3] * 0.5;
      group.add(m);
      if (idx === 1 || idx === 3) {
        const port = new THREE.Mesh(new THREE.CircleGeometry(0.24, 10), new THREE.MeshBasicMaterial({ color: '#ffdf9e' }));
        port.position.set(0, s[0] + s[3] * 0.5, s[1] * 0.96);
        group.add(port);
      }
    });

    const flare = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 1.32, 0.72, 16), stoneMat);
    flare.position.y = 17.5;
    group.add(flare);

    const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.1, 0.32, 16), darkMat);
    deck.position.y = 17.95;
    group.add(deck);

    const railTop = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.075, 6, 20), darkMat);
    railTop.rotation.x = Math.PI / 2;
    railTop.position.y = 18.85;
    group.add(railTop);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.92, 5), darkMat);
      post.position.set(Math.cos(a) * 1.98, 18.4, Math.sin(a) * 1.98);
      group.add(post);

      const mullion = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.95, 5), darkMat);
      mullion.position.set(Math.cos(a) * 1.12, 19.05, Math.sin(a) * 1.12);
      group.add(mullion);
    }

    const lanternMat = new THREE.MeshBasicMaterial({ color: o.beaconColor, fog: false });
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 1.88, 16), lanternMat);
    lantern.position.y = 19.05;
    group.add(lantern);

    const roofPts = [
      new THREE.Vector2(1.48, 0),
      new THREE.Vector2(1.36, 0.45),
      new THREE.Vector2(0.92, 1.25),
      new THREE.Vector2(0.32, 1.95),
      new THREE.Vector2(0.02, 2.35)
    ];
    const roof = new THREE.Mesh(new THREE.LatheGeometry(roofPts, 16), redMat);
    roof.position.y = 20.0;
    group.add(roof);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 1.1, 6), new THREE.MeshBasicMaterial({ color: '#ffd98a' }));
    spire.position.y = 22.8;
    group.add(spire);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff2cc' }));
    finial.position.y = 22.45;
    group.add(finial);

    const halo = makeGlowSprite(o.beaconColor, 15, 0.80);
    halo.position.y = 19.1;
    group.add(halo);

    // Subtle warm shimmer reflection column on water near islet base
    const waterRefl = makeGlowSprite(o.beaconColor, 18, 0.24);
    waterRefl.position.set(0, 0.5, 4.5);
    waterRefl.scale.set(9, 2.6, 1);
    group.add(waterRefl);

    const beamPivot = new THREE.Group();
    beamPivot.position.y = 19.1;
    const beamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
      uniforms: {
        uColor: { value: new THREE.Color(o.beaconColor) },
        uOpacity: { value: o.beamOpacity },
        uLen: { value: o.beamLength }
      },
      vertexShader: [
        'varying float vAlong;',
        'varying vec3 vNorm;',
        'varying vec3 vView;',
        'uniform float uLen;',
        'void main() {',
        '  vAlong = clamp(abs(position.z) / max(1.0, uLen), 0.0, 1.0);',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  vNorm = normalize(normalMatrix * normal);',
        '  vView = normalize(-mv.xyz);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uColor;',
        'uniform float uOpacity;',
        'varying float vAlong;',
        'varying vec3 vNorm;',
        'varying vec3 vView;',
        'void main() {',
        '  float edge = pow(abs(dot(normalize(vNorm), normalize(vView))), 1.75);',
        '  float fadeOut = pow(1.0 - vAlong, 2.35);',
        '  float fadeIn = smoothstep(0.0, 0.06, vAlong);',
        '  float a = edge * fadeOut * fadeIn * uOpacity;',
        '  gl_FragColor = vec4(uColor, a);',
        '}'
      ].join('\n')
    });
    const beamGeo = new THREE.ConeGeometry(o.beamRadius, o.beamLength, 20, 1, true);
    beamGeo.translate(0, -o.beamLength / 2, 0);
    beamGeo.rotateX(Math.PI / 2);

    const beamA = new THREE.Mesh(beamGeo, beamMat);
    beamA.rotation.x = 0.04;
    const beamB = new THREE.Mesh(beamGeo, beamMat);
    beamB.rotation.y = Math.PI;
    beamB.rotation.x = -0.04;
    beamPivot.add(beamA, beamB);
    group.add(beamPivot);

    group.scale.setScalar(o.scale);

    return {
      group: group,
      beamMat: beamMat,
      halo: halo,
      update: function (dt, time) {
        beamPivot.rotation.y += dt * o.spinSpeed;
        const pulse = 0.78 + 0.22 * Math.sin(time * 2.1);
        halo.scale.setScalar(15 * (0.92 + 0.14 * Math.sin(time * 2.1)));
        halo.material.opacity = 0.72 * pulse;
        waterRefl.material.opacity = 0.20 * (0.75 + 0.25 * Math.sin(time * 3.1));
        beamMat.uniforms.uOpacity.value = o.beamOpacity * (0.85 + 0.2 * Math.sin(time * 1.4));
      }
    };
  }

  function createSeagullFlock(THREE, rng, opts) {
    const o = Object.assign({
      count: 10,
      center: new THREE.Vector3(0, 26, -110),
      radiusX: 55,
      radiusZ: 28,
      heightSpan: 10,
      scale: 1.0,
      bodyColor: '#fffdf8',
      tipColor: '#56647a'
    }, opts || {});

    const group = new THREE.Group();
    const whiteMat = new THREE.MeshBasicMaterial({ color: o.bodyColor, side: THREE.DoubleSide, fog: false });
    const tipMat = new THREE.MeshBasicMaterial({ color: o.tipColor, side: THREE.DoubleSide, fog: false });

    const innerWing = new THREE.BufferGeometry();
    innerWing.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0, 0.22,  0.88, 0.14, 0.08,  0, 0, -0.22,
      0.88, 0.14, 0.08,  0.88, 0.14, -0.14,  0, 0, -0.22
    ], 3));

    const outerWing = new THREE.BufferGeometry();
    outerWing.setAttribute('position', new THREE.Float32BufferAttribute([
      0.88, 0.14, 0.08,  1.62, -0.06, -0.11,  0.88, 0.14, -0.14
    ], 3));

    const bodyGeo = new THREE.ConeGeometry(0.14, 0.98, 6);
    bodyGeo.rotateX(Math.PI / 2);

    const birds = [];
    for (let i = 0; i < o.count; i++) {
      const bird = new THREE.Group();
      bird.add(new THREE.Mesh(bodyGeo, whiteMat));

      const wingR = new THREE.Group();
      wingR.add(new THREE.Mesh(innerWing, whiteMat));
      wingR.add(new THREE.Mesh(outerWing, tipMat));
      bird.add(wingR);

      const wingL = new THREE.Group();
      wingL.scale.x = -1;
      wingL.add(new THREE.Mesh(innerWing, whiteMat));
      wingL.add(new THREE.Mesh(outerWing, tipMat));
      bird.add(wingL);

      const s = o.scale * rng.range(0.76, 1.32);
      bird.scale.setScalar(s);
      group.add(bird);

      birds.push({
        g: bird, wL: wingL, wR: wingR,
        ang: rng() * Math.PI * 2,
        spd: rng.range(0.08, 0.16) * (rng() < 0.5 ? 1 : -1),
        rx: o.radiusX * rng.range(0.55, 1.25),
        rz: o.radiusZ * rng.range(0.55, 1.25),
        yOff: rng.range(-o.heightSpan * 0.5, o.heightSpan * 0.5),
        ph: rng() * Math.PI * 2,
        flapFreq: rng.range(3.8, 5.4)
      });
    }

    const nextP = new THREE.Vector3();
    return {
      group: group,
      update: function (dt, time) {
        for (let i = 0; i < birds.length; i++) {
          const b = birds[i];
          b.ang += b.spd * dt;
          const x = o.center.x + Math.cos(b.ang) * b.rx;
          const z = o.center.z + Math.sin(b.ang) * b.rz;
          const y = o.center.y + b.yOff + Math.sin(time * 0.7 + b.ph) * 1.6;
          b.g.position.set(x, y, z);

          const a2 = b.ang + (b.spd > 0 ? 0.04 : -0.04);
          nextP.set(
            o.center.x + Math.cos(a2) * b.rx,
            o.center.y + b.yOff + Math.sin((time + 0.08) * 0.7 + b.ph) * 1.6,
            o.center.z + Math.sin(a2) * b.rz
          );
          b.g.lookAt(nextP);
          b.g.rotateZ(b.spd > 0 ? 0.18 : -0.18);

          const glide = 0.5 + 0.5 * Math.sin(time * 0.55 + b.ph);
          const flap = Math.sin(time * b.flapFreq + b.ph) * (0.14 + 0.38 * glide);
          b.wR.rotation.z = flap;
          b.wL.rotation.z = -flap;
        }
      }
    };
  }

  function createZhanqiaoPier(THREE, makeToon, makeGlowSprite, opts) {
    const o = Object.assign({
      length: 96,
      width: 5.2,
      deckY: 2.4,
      colorStone: '#9e8fa4',
      colorRoof: '#ca4c4e',
      colorWall: '#f8ece0'
    }, opts || {});

    const group = new THREE.Group();
    const stoneMat = makeToon(o.colorStone, { emissive: '#3a3048', emissiveIntensity: 0.22 });
    const roofMat = makeToon(o.colorRoof, { emissive: '#582028', emissiveIntensity: 0.24 });
    const wallMat = makeToon(o.colorWall, { emissive: '#4d3a34', emissiveIntensity: 0.18 });
    const pillarMat = makeToon('#b43a3e', { emissive: '#481820', emissiveIntensity: 0.22 });
    const goldMat = new THREE.MeshBasicMaterial({ color: '#ffe094', fog: false });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(o.width, 0.9, o.length), stoneMat);
    deck.position.set(0, o.deckY, -o.length / 2);
    group.add(deck);

    for (let side = -1; side <= 1; side += 2) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.65, o.length), wallMat);
      rail.position.set(side * (o.width * 0.48), o.deckY + 0.72, -o.length / 2);
      group.add(rail);
    }

    const lampGeo = new THREE.SphereGeometry(0.32, 8, 6);
    const pileGeo = new THREE.CylinderGeometry(0.5, 0.62, o.deckY + 3.0, 8);
    for (let z = -6; z > -o.length + 4; z -= 10) {
      for (let side = -1; side <= 1; side += 2) {
        const pile = new THREE.Mesh(pileGeo, stoneMat);
        pile.position.set(side * (o.width * 0.42), (o.deckY - 3.0) * 0.5, z);
        group.add(pile);

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.3, 6), stoneMat);
        pole.position.set(side * (o.width * 0.46), o.deckY + 1.5, z);
        group.add(pole);

        const bulb = new THREE.Mesh(lampGeo, goldMat);
        bulb.position.set(side * (o.width * 0.46), o.deckY + 2.75, z);
        group.add(bulb);
      }
    }

    const tipZ = -o.length - 6.2;
    const plaza1 = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 10.4, 1.4, 8), stoneMat);
    plaza1.position.set(0, o.deckY - 0.1, tipZ);
    group.add(plaza1);

    const plaza2 = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 8.2, 0.65, 8), wallMat);
    plaza2.position.set(0, o.deckY + 0.85, tipZ);
    group.add(plaza2);

    function makePagodaRoof(radOut, radIn, height) {
      const pts = [
        new THREE.Vector2(radOut, 0.42),
        new THREE.Vector2(radOut * 0.85, 0),
        new THREE.Vector2(radOut * 0.54, height * 0.38),
        new THREE.Vector2(radIn * 1.05, height * 0.82),
        new THREE.Vector2(radIn * 0.35, height)
      ];
      return new THREE.LatheGeometry(pts, 8);
    }

    const floor1 = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.8, 3.8, 8), wallMat);
    floor1.position.set(0, o.deckY + 2.9, tipZ);
    group.add(floor1);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.8, 6), pillarMat);
      col.position.set(Math.cos(a) * 5.7, o.deckY + 2.9, tipZ + Math.sin(a) * 5.7);
      group.add(col);
    }

    const eave1 = new THREE.Mesh(makePagodaRoof(8.8, 4.3, 2.75), roofMat);
    eave1.position.set(0, o.deckY + 4.65, tipZ);
    group.add(eave1);

    // Golden cornice trim under lower roof
    const trim1 = new THREE.Mesh(new THREE.TorusGeometry(6.1, 0.12, 6, 8), goldMat);
    trim1.rotation.x = Math.PI / 2;
    trim1.position.set(0, o.deckY + 4.7, tipZ);
    group.add(trim1);

    const floor2 = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.9, 3.1, 8), wallMat);
    floor2.position.set(0, o.deckY + 7.5, tipZ);
    group.add(floor2);

    const glowRing = new THREE.Mesh(new THREE.CylinderGeometry(3.96, 3.96, 1.3, 8), new THREE.MeshBasicMaterial({ color: '#ffe3a4' }));
    glowRing.position.set(0, o.deckY + 7.5, tipZ);
    group.add(glowRing);

    const eave2 = new THREE.Mesh(makePagodaRoof(7.0, 0.25, 3.9), roofMat);
    eave2.position.set(0, o.deckY + 8.95, tipZ);
    group.add(eave2);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8), goldMat);
    finial.position.set(0, o.deckY + 13.1, tipZ);
    group.add(finial);

    const pavGlow = makeGlowSprite('#ffd69a', 20, 0.42);
    pavGlow.position.set(0, o.deckY + 6.8, tipZ);
    group.add(pavGlow);

    return { group: group };
  }

  function createSailboats(THREE, rng, opts) {
    const o = Object.assign({
      count: 6,
      xRange: [-190, 190],
      zRange: [-280, -110],
      y: 0.4,
      scale: 1.0
    }, opts || {});

    const group = new THREE.Group();
    const hullMat = new THREE.MeshBasicMaterial({ color: '#4c546e', fog: true });
    const deckMat = new THREE.MeshBasicMaterial({ color: '#f3e7d6', fog: true });
    const sailMat = new THREE.MeshBasicMaterial({ color: '#fffbf2', side: THREE.DoubleSide, fog: true });
    const sail2Mat = new THREE.MeshBasicMaterial({ color: '#e6eff6', side: THREE.DoubleSide, fog: true });
    const wakeMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.34, depthWrite: false });

    const hullPts = [
      new THREE.Vector2(0.02, -2.5),
      new THREE.Vector2(0.62, -0.6),
      new THREE.Vector2(0.68, 1.2),
      new THREE.Vector2(0.42, 2.3),
      new THREE.Vector2(0.02, 2.4)
    ];
    const hullGeo = new THREE.LatheGeometry(hullPts, 6);
    hullGeo.rotateX(Math.PI / 2);
    hullGeo.scale(1.0, 0.55, 1.0);

    const mainSail = new THREE.BufferGeometry();
    mainSail.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0.85, 0.1,  0, 5.8, 0.05,  0.22, 1.05, 2.75
    ], 3));
    const jibSail = new THREE.BufferGeometry();
    jibSail.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0.95, -0.18,  0, 4.85, -0.1,  -0.16, 1.05, -2.25
    ], 3));
    const mastGeo = new THREE.CylinderGeometry(0.05, 0.07, 5.8, 5);
    const wakeGeo = new THREE.PlaneGeometry(1.4, 5.2).rotateX(-Math.PI / 2);

    const boats = [];
    for (let i = 0; i < o.count; i++) {
      const b = new THREE.Group();
      const hull = new THREE.Mesh(hullGeo, hullMat);
      hull.position.y = 0.25;
      b.add(hull);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 1.4), deckMat);
      cabin.position.set(0, 0.62, 0.3);
      b.add(cabin);
      const mast = new THREE.Mesh(mastGeo, deckMat);
      mast.position.set(0, 3.1, 0);
      b.add(mast);
      b.add(new THREE.Mesh(mainSail, sailMat));
      b.add(new THREE.Mesh(jibSail, sail2Mat));
      const wake = new THREE.Mesh(wakeGeo, wakeMat);
      wake.position.set(0, 0.08, 3.6);
      b.add(wake);

      const x = rng.range(o.xRange[0], o.xRange[1]);
      const z = rng.range(o.zRange[0], o.zRange[1]);
      const sc = o.scale * rng.range(0.78, 1.35);
      b.position.set(x, o.y, z);
      b.rotation.y = rng.range(-Math.PI, Math.PI);
      b.scale.setScalar(sc);
      group.add(b);
      boats.push({
        g: b, ph: rng() * Math.PI * 2,
        vx: rng.range(0.28, 0.72) * (rng() < 0.5 ? 1 : -1)
      });
    }

    return {
      group: group,
      update: function (dt, time) {
        for (let i = 0; i < boats.length; i++) {
          const b = boats[i];
          b.g.position.x += b.vx * dt;
          if (b.g.position.x > o.xRange[1] + 20) b.g.position.x = o.xRange[0] - 20;
          if (b.g.position.x < o.xRange[0] - 20) b.g.position.x = o.xRange[1] + 20;
          b.g.position.y = o.y + Math.sin(time * 1.2 + b.ph) * 0.25;
          b.g.rotation.z = Math.sin(time * 1.1 + b.ph) * 0.08;
        }
      }
    };
  }

  function createConchShellProp(THREE, makeToon) {
    const g = new THREE.Group();
    const shellMat = makeToon('#f7e3ce', { emissive: '#6e4c44', emissiveIntensity: 0.14 });
    const ribMat = makeToon('#e8c2a8');
    const innerMat = makeToon('#eb9e94');
    const whorls = [
      [0, 0.024, 0, 0.044, 0.030, 0.038, 0],
      [0.030, 0.021, 0.008, 0.034, 0.023, 0.029, 0.32],
      [0.052, 0.018, 0.014, 0.024, 0.017, 0.021, 0.54],
      [0.068, 0.015, 0.018, 0.015, 0.012, 0.014, 0.76],
      [0.079, 0.012, 0.021, 0.008, 0.007, 0.008, 0.95]
    ];
    whorls.forEach(function (w, i) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), i % 2 === 0 ? shellMat : ribMat);
      m.position.set(w[0], w[1], w[2]);
      m.scale.set(w[3], w[4], w[5]);
      m.rotation.y = w[6];
      g.add(m);
    });
    const lip = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), innerMat);
    lip.position.set(-0.026, 0.016, 0.014);
    lip.scale.set(1.15, 0.72, 1.35);
    g.add(lip);

    // Mini bronze "Creating Sun" Goddess + Pipeline desk ornament right next to the shell
    const miniSun = new THREE.Group();
    miniSun.position.set(-0.11, 0, -0.10);
    const bMat = makeToon('#c68e54', { emissive: '#583418', emissiveIntensity: 0.28 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.014, 0.026), makeToon('#4b4858'));
    base.position.y = 0.007;
    miniSun.add(base);
    // Left earth block + vertical & horizontal miniature pipeline
    const mBlock = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.018, 0.016), bMat);
    mBlock.position.set(-0.014, 0.022, 0);
    miniSun.add(mBlock);
    const mV = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.044, 6), bMat);
    mV.position.set(-0.012, 0.052, 0);
    miniSun.add(mV);
    const mH = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.056, 6), bMat);
    mH.rotation.z = Math.PI / 2;
    mH.position.set(0.0, 0.074, 0);
    miniSun.add(mH);
    // Right miniature Goddess silhouette lifting the beam
    const mBody = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.010, 0.042, 8), bMat);
    mBody.position.set(0.018, 0.036, 0);
    miniSun.add(mBody);
    const mHead = new THREE.Mesh(new THREE.SphereGeometry(0.0046, 8, 6), bMat);
    mHead.position.set(0.018, 0.061, 0);
    miniSun.add(mHead);
    const mArm = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0022, 0.024, 6), bMat);
    mArm.position.set(0.015, 0.064, 0);
    miniSun.add(mArm);
    // Glowing solar orb on upper-left pipeline intersection
    const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffe394' }));
    sunOrb.position.set(-0.012, 0.074, 0);
    miniSun.add(sunOrb);
    g.add(miniSun);

    // Warm glowing Qingdao starlight wishing glass bottle (星光海浪漂流瓶)
    const bottle = new THREE.Group();
    bottle.position.set(0.115, 0, -0.055);
    const glassMat = new THREE.MeshBasicMaterial({
      color: '#a8dff8', transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false
    });
    const corkMat = makeToon('#b4865c');
    const sandMat = makeToon('#edd8b4');
    const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.078, 12), glassMat);
    bBody.position.y = 0.042;
    const bNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.018, 0.024, 10), glassMat);
    bNeck.position.y = 0.092;
    const bCork = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.009, 0.018, 8), corkMat);
    bCork.position.y = 0.106;
    const bSand = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.022, 0.018, 10), sandMat);
    bSand.position.y = 0.011;
    bottle.add(bBody, bNeck, bCork, bSand);
    // Tiny warm glowing fairy fireflies inside the bottle
    const starMat = new THREE.MeshBasicMaterial({ color: '#ffea9c' });
    [[0.006, 0.032, 0.005], [-0.007, 0.048, -0.004], [0.002, 0.062, 0.006], [-0.005, 0.026, -0.008]].forEach(function (pt) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.0038, 6, 6), starMat);
      s.position.set(pt[0], pt[1], pt[2]);
      bottle.add(s);
    });
    g.add(bottle);

    return g;
  }

  function createGraduateFigure(THREE, makeToon, makeGlowSprite) {
    // Makoto Shinkai anime-film-grade 3D graduate silhouette gazing out over Tangdao Bay
    const g = new THREE.Group();
    const coatMat = makeToon('#f8ecdd', { emissive: '#685058', emissiveIntensity: 0.28 });
    const lapelMat = makeToon('#e8d5c2', { emissive: '#543f46', emissiveIntensity: 0.22 });
    const buckleMat = new THREE.MeshBasicMaterial({ color: '#f6d486' });
    const pantMat = makeToon('#293450', { emissive: '#1b223a', emissiveIntensity: 0.22 });
    const hairMat = makeToon('#261e34', { emissive: '#30223c', emissiveIntensity: 0.26 });
    const hairSheenMat = new THREE.MeshBasicMaterial({ color: '#ffe0ba', transparent: true, opacity: 0.44, side: THREE.DoubleSide });
    const skinMat = makeToon('#f6dac6', { emissive: '#563e3a', emissiveIntensity: 0.16 });
    const scarfMat = makeToon('#d64856', { emissive: '#68202c', emissiveIntensity: 0.30, side: THREE.DoubleSide });
    const ribbonMat = makeToon('#e86472', { emissive: '#62222c', emissiveIntensity: 0.28, side: THREE.DoubleSide });
    const shoeMat = makeToon('#f2e9de');

    // Soft cast shadow ellipse under boots
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.28, 18).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#1b182c', transparent: true, opacity: 0.28, depthWrite: false })
    );
    shadow.position.set(0.02, 0.008, 0.04);
    g.add(shadow);

    // Contrapposto standing legs with subtle ankle taper
    [[-0.080, 0.02, 0.028], [0.090, -0.02, -0.022]].forEach(function (cfg) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.048, 0.76, 12), pantMat);
      leg.position.set(cfg[0], 0.40, cfg[1]);
      leg.rotation.z = cfg[2];
      g.add(leg);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.062, 0.20), shoeMat);
      shoe.position.set(cfg[0] * 1.05, 0.034, cfg[1] - 0.04);
      g.add(shoe);
    });

    // Sculpted Lathe wool trench coat with refined waist & flowing A-line flare
    const coatPts = [
      new THREE.Vector2(0.262, 0.0),
      new THREE.Vector2(0.214, 0.22),
      new THREE.Vector2(0.148, 0.43),
      new THREE.Vector2(0.184, 0.65),
      new THREE.Vector2(0.172, 0.75),
      new THREE.Vector2(0.084, 0.80)
    ];
    const coatGeo = new THREE.LatheGeometry(coatPts, 24);
    coatGeo.scale(1.16, 1.0, 0.70);
    const coat = new THREE.Mesh(coatGeo, coatMat);
    coat.position.set(0, 0.60, 0);
    g.add(coat);

    // Tailored Trench Coat Storm Flap (背部风衣披肩) + Waist Belt + Golden Buckle
    const stormFlapPts = [
      new THREE.Vector2(0.195, 0.0),
      new THREE.Vector2(0.186, 0.14),
      new THREE.Vector2(0.148, 0.24)
    ];
    const flapGeo = new THREE.LatheGeometry(stormFlapPts, 18, -Math.PI * 0.42, Math.PI * 0.84);
    flapGeo.scale(1.16, 1.0, 0.74);
    const stormFlap = new THREE.Mesh(flapGeo, lapelMat);
    stormFlap.position.set(0, 1.13, 0.012);
    g.add(stormFlap);

    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.019, 6, 20), lapelMat);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.18, 0.74, 1);
    belt.position.set(0, 1.03, 0);
    g.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.036, 0.018), buckleMat);
    buckle.position.set(0, 1.03, 0.118);
    g.add(buckle);

    // Graceful arms leaning softly toward the railing
    const armCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.20, 1.32, 0.0),
      new THREE.Vector3(-0.24, 1.12, -0.10),
      new THREE.Vector3(-0.20, 1.03, -0.30)
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(armCurveL, 12, 0.045, 8, false), coatMat));
    const handL = new THREE.Mesh(new THREE.SphereGeometry(0.033, 8, 6), skinMat);
    handL.position.set(-0.20, 1.03, -0.31);
    g.add(handL);

    const armCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.20, 1.32, 0.0),
      new THREE.Vector3(0.24, 1.12, -0.11),
      new THREE.Vector3(0.20, 1.04, -0.31)
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(armCurveR, 12, 0.045, 8, false), coatMat));
    const handR = new THREE.Mesh(new THREE.SphereGeometry(0.033, 8, 6), skinMat);
    handR.position.set(0.20, 1.04, -0.32);
    g.add(handR);

    // Neck + sculpted anime head gazing gently upward toward sunrise & lighthouse
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.045, 0.12, 8), skinMat);
    neck.position.set(0, 1.43, -0.01);
    g.add(neck);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.56, -0.01);
    headGroup.rotation.x = 0.07; // slight poetic upward gaze
    g.add(headGroup);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.130, 20, 18), hairMat);
    skull.scale.set(0.96, 1.04, 1.0);
    headGroup.add(skull);

    // Dual Anime Golden Backlit Crown Sheen Arcs (新海诚逆光发冠高光)
    const sheenArc = new THREE.Mesh(new THREE.TorusGeometry(0.113, 0.011, 6, 22, Math.PI * 0.78), hairSheenMat);
    sheenArc.position.set(0.02, 0.042, 0.046);
    sheenArc.rotation.set(0.55, 0.25, 0.36);
    headGroup.add(sheenArc);

    const sheenArc2 = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.006, 6, 18, Math.PI * 0.45), hairSheenMat);
    sheenArc2.position.set(-0.02, 0.068, 0.015);
    sheenArc2.rotation.set(0.85, -0.2, 0.8);
    headGroup.add(sheenArc2);

    const hairStrands = [];
    const strandSpecs = [
      [ 0.00,  -0.02, 0.088, 0.115, 0.50,  0.00],
      [-0.055, -0.03, 0.078, 0.090, 0.47,  0.10],
      [ 0.055, -0.03, 0.078, 0.090, 0.47, -0.10],
      [-0.095, -0.035, 0.055, 0.072, 0.42,  0.20],
      [ 0.095, -0.035, 0.055, 0.072, 0.42, -0.20],
      [-0.122, -0.045, 0.022, 0.055, 0.35,  0.28],
      [ 0.122, -0.045, 0.022, 0.055, 0.35, -0.28]
    ];
    strandSpecs.forEach(function (st, idx) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(st[3], st[4], 10), hairMat);
      cone.geometry.translate(0, -st[4] * 0.48, 0);
      cone.scale.set(1.0, 1.0, 0.40);
      cone.position.set(st[0], st[1], st[2]);
      cone.rotation.z = st[5];
      headGroup.add(cone);
      hairStrands.push({ m: cone, baseZ: st[5], ph: idx * 0.72 });
    });

    // Delicate coral half-up hair ribbon bow + animated twin ribbon tails!
    const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.072, 6), ribbonMat);
    bowL.rotation.z = Math.PI / 2;
    bowL.position.set(-0.034, -0.044, 0.129);
    const bowR = bowL.clone();
    bowR.rotation.z = -Math.PI / 2;
    bowR.position.x = 0.034;
    const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), ribbonMat);
    bowKnot.position.set(0, -0.044, 0.132);
    headGroup.add(bowL, bowR, bowKnot);

    // Subtle sunlit atmospheric halo behind graduate silhouette
    if (makeGlowSprite) {
      const aura = makeGlowSprite('#ffe0b4', 1.65, 0.22);
      aura.position.set(0.05, 1.40, -0.20);
      g.add(aura);
    }

    // Knit collar + Vertex-animated flowing silk scarf cloth & hair ribbon tails!
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.124, 0.046, 8, 18), scarfMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.38, 0.0);
    g.add(collar);

    function makeClothTail(w, len, xOff, yOff, zOff, mat, parent) {
      const geo = new THREE.PlaneGeometry(w, len, 2, 10);
      geo.translate(0, -len / 2, 0);
      const pos = geo.attributes.position;
      const base = new Float32Array(pos.array);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(xOff, yOff, zOff);
      (parent || g).add(mesh);
      return { geo: geo, pos: pos, base: base, len: len };
    }
    const tailA = makeClothTail(0.098, 0.58, -0.072, 1.37, 0.114, scarfMat, g);
    const tailB = makeClothTail(0.074, 0.44, -0.015, 1.37, 0.128, scarfMat, g);
    const ribA = makeClothTail(0.020, 0.19, -0.014, -0.052, 0.132, ribbonMat, headGroup);
    const ribB = makeClothTail(0.018, 0.15,  0.016, -0.052, 0.132, ribbonMat, headGroup);

    function animateCloth(tail, time, wind, phase, scale) {
      const sc = scale || 1.0;
      const arr = tail.pos.array;
      const b = tail.base;
      const wAmp = (0.068 + wind * 0.10) * sc;
      for (let i = 0; i < tail.pos.count; i++) {
        const bx = b[i * 3], by = b[i * 3 + 1], bz = b[i * 3 + 2];
        const u = Math.max(0, -by / tail.len);
        const wave = Math.sin(time * 3.1 - u * 4.4 + phase) * wAmp * u * u;
        const driftX = ((-0.095 - wind * 0.13) * u * u + Math.cos(time * 2.1 - u * 3.2 + phase) * 0.036 * u) * sc;
        const liftZ = 0.08 * u * sc + wave;
        arr[i * 3] = bx + driftX;
        arr[i * 3 + 1] = by + Math.abs(driftX) * 0.15;
        arr[i * 3 + 2] = bz + liftZ;
      }
      tail.pos.needsUpdate = true;
    }

    return {
      group: g,
      update: function (time, wind) {
        const w = wind || 0;
        animateCloth(tailA, time, w, 0.0, 1.0);
        animateCloth(tailB, time, w, 1.35, 0.92);
        animateCloth(ribA, time * 1.18, w, 0.6, 0.45);
        animateCloth(ribB, time * 1.18, w, 2.0, 0.40);
        for (let i = 0; i < hairStrands.length; i++) {
          const hs = hairStrands[i];
          hs.m.rotation.x = 0.10 + Math.sin(time * 2.05 + hs.ph) * 0.065 * (1 + w * 1.4);
          hs.m.rotation.z = hs.baseZ + Math.cos(time * 1.65 + hs.ph) * 0.042 * (1 + w * 1.4);
        }
        headGroup.rotation.y = Math.sin(time * 0.30) * 0.075;
        coat.rotation.z = Math.sin(time * 0.72) * 0.008;
      }
    };
  }

  /**
   * 3D 体积耶稣光柱 / 丁达尔光束（createSunGodRays）
   * 在日落南门、图书馆云开见光与唐岛湾黎明中洒下温柔倾斜的动漫电影级光柱
   */
  function createSunGodRays(THREE, opts) {
    const o = Object.assign({
      count: 6,
      color: '#ffe0a8',
      origin: [160, 115, -360],
      spreadX: 260,
      length: 340,
      width: 48,
      tiltZ: -0.44,
      opacity: 0.20
    }, opts || {});

    const group = new THREE.Group();
    const uniforms = {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(o.color) },
      uOpacity: { value: o.opacity }
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      transparent: true,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: [
        'attribute float aPhase;',
        'varying vec2 vUv;',
        'varying float vPhase;',
        'void main(){',
        '  vUv = uv;',
        '  vPhase = aPhase;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime, uOpacity;',
        'uniform vec3 uColor;',
        'varying vec2 vUv;',
        'varying float vPhase;',
        'void main(){',
        '  // Soft radial edge fade across beam width (x) and smooth fade at top & bottom ends (y)',
        '  float across = sin(vUv.x * 3.14159265);',
        '  across = pow(max(across, 0.0), 2.4);',
        '  float along = smoothstep(0.0, 0.42, vUv.y) * smoothstep(1.0, 0.14, vUv.y);',
        '  float shimmer = 0.72 + 0.28 * sin(uTime * 0.65 + vPhase * 6.283 + vUv.x * 3.0);',
        '  float a = across * along * shimmer * uOpacity;',
        '  if(a < 0.003) discard;',
        '  gl_FragColor = vec4(uColor, a);',
        '}'
      ].join('\n')
    });

    for (let i = 0; i < o.count; i++) {
      const t = o.count > 1 ? (i / (o.count - 1) - 0.5) : 0;
      const w = o.width * (0.72 + ((i * 37) % 10) * 0.06);
      const h = o.length * (0.85 + ((i * 23) % 10) * 0.03);
      const geo = new THREE.PlaneGeometry(w, h, 1, 1);
      const phases = new Float32Array(geo.attributes.position.count).fill(i / Math.max(1, o.count));
      geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
      const beam = new THREE.Mesh(geo, mat);
      beam.position.set(
        o.origin[0] + t * o.spreadX,
        o.origin[1] - h * 0.22 + Math.abs(t) * 14,
        o.origin[2] + (i % 3) * 14
      );
      beam.rotation.z = o.tiltZ + t * 0.24;
      beam.renderOrder = -4;
      group.add(beam);
    }

    return {
      group: group,
      uniforms: uniforms,
      setOpacity: function (val) { uniforms.uOpacity.value = val; },
      update: function (dt, time) {
        uniforms.uTime.value = time;
      }
    };
  }

  /**
   * 3D 新海诚星空流星雨（createMeteorShower）
   * 适用于序章听潮窗台与第二章深夜望海操场，每隔数秒划过银蓝金尾流星
   */
  function createMeteorShower(THREE, rng, opts) {
    const o = Object.assign({
      count: 4,
      xRange: [-110, 110],
      yRange: [35, 95],
      zRange: [-210, -140],
      length: 18,
      speed: 72,
      color: '#d8f0ff'
    }, opts || {});

    const group = new THREE.Group();
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color(o.color) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform vec3 uColor;',
        'varying vec2 vUv;',
        'void main(){',
        '  float tail = pow(vUv.x, 2.2);',
        '  float core = pow(max(0.0, 1.0 - abs(vUv.y - 0.5) * 2.0), 1.8);',
        '  float head = smoothstep(0.86, 1.0, vUv.x) * core;',
        '  vec3 col = mix(uColor, vec3(1.0, 0.98, 0.88), head);',
        '  gl_FragColor = vec4(col, tail * core * 0.95);',
        '}'
      ].join('\n')
    });

    const meteors = [];
    for (let i = 0; i < o.count; i++) {
      const len = o.length * rng.range(0.75, 1.35);
      const geo = new THREE.PlaneGeometry(len, 0.45);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.z = -0.36 - rng.range(-0.12, 0.14);
      mesh.visible = false;
      mesh.renderOrder = -3;
      group.add(mesh);
      meteors.push({
        m: mesh,
        x0: 0, y0: 0, z0: 0,
        vx: 0, vy: 0,
        t: 0, dur: 0.9,
        wait: rng.range(0.6, 5.5) + i * 1.9
      });
    }

    function spawn(mt) {
      mt.x0 = rng.range(o.xRange[0], o.xRange[1]);
      mt.y0 = rng.range(o.yRange[0], o.yRange[1]);
      mt.z0 = rng.range(o.zRange[0], o.zRange[1]);
      const ang = mt.m.rotation.z;
      const spd = o.speed * rng.range(0.85, 1.25);
      mt.vx = Math.cos(ang) * spd;
      mt.vy = Math.sin(ang) * spd;
      mt.dur = rng.range(0.75, 1.35);
      mt.t = 0;
      mt.m.visible = true;
    }

    return {
      group: group,
      update: function (dt) {
        for (let i = 0; i < meteors.length; i++) {
          const mt = meteors[i];
          if (!mt.m.visible) {
            mt.wait -= dt;
            if (mt.wait <= 0) spawn(mt);
            continue;
          }
          mt.t += dt;
          if (mt.t >= mt.dur) {
            mt.m.visible = false;
            mt.wait = rng.range(3.2, 8.5);
            continue;
          }
          const k = mt.t / mt.dur;
          mt.m.position.set(mt.x0 + mt.vx * mt.t, mt.y0 + mt.vy * mt.t, mt.z0);
          const sc = Math.sin(k * Math.PI);
          mt.m.scale.set(0.5 + sc * 0.7, 0.7 + sc * 0.6, 1);
        }
      }
    };
  }

  /**
   * 3D 雨夜广场水洼涟漪（createRainRipples）
   * 适用于第三章听涛图书馆雨夜广场，雨滴坠落激起层层银白微光波纹
   */
  function createRainRipples(THREE, rng, opts) {
    const o = Object.assign({
      count: 26,
      xRange: [-14, 14],
      zRange: [-40, 2],
      y: 0.045,
      color: '#cbe8f8'
    }, opts || {});

    const group = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(0.72, 1.0, 22).rotateX(-Math.PI / 2);
    const items = [];

    for (let i = 0; i < o.count; i++) {
      const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
        color: o.color,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      }));
      m.position.set(rng.range(o.xRange[0], o.xRange[1]), o.y, rng.range(o.zRange[0], o.zRange[1]));
      group.add(m);
      items.push({
        m: m,
        age: rng() * 1.4,
        life: rng.range(0.85, 1.55),
        maxR: rng.range(0.45, 1.15)
      });
    }

    return {
      group: group,
      update: function (dt, intensity) {
        const rs = intensity === undefined ? 1.0 : intensity;
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          it.age += dt;
          if (it.age >= it.life) {
            it.age = 0;
            it.m.position.set(rng.range(o.xRange[0], o.xRange[1]), o.y, rng.range(o.zRange[0], o.zRange[1]));
          }
          const u = it.age / it.life;
          const r = 0.08 + u * it.maxR;
          it.m.scale.setScalar(r);
          it.m.material.opacity = (1 - u) * (1 - u) * 0.42 * rs;
        }
      }
    };
  }

  /**
   * 终章观海天台氛围布景套件（createRooftopAtmosphereProps）
   * 含：沿栏杆垂挂的暖光爱迪生串灯、纸箱上的学士帽与红丝带毕业卷轴、左右盆栽青岛蓝绣球、黄铜观海望远镜、星光漂流瓶
   */
  function createRooftopAtmosphereProps(THREE, makeToon, makeGlowSprite, opts) {
    const o = Object.assign({
      postsX: [-4, -2, 0, 2, 4],
      zRail: -2.0,
      yRail: 1.15,
      boxTop: [2.2, 0.9, -1.6]
    }, opts || {});

    const group = new THREE.Group();
    const wireMat = new THREE.MeshBasicMaterial({ color: '#2b2d42' });
    const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffefc2' });
    const bulbs = [];

    // 1. Warm Cafe Fairy String Lights draped in catenary arcs between front railing posts
    const xs = o.postsX && o.postsX.length >= 2 ? o.postsX : [-4.5, -2.2, 0, 2.2, 4.5];
    for (let i = 0; i < xs.length - 1; i++) {
      const x0 = xs[i], x1 = xs[i + 1];
      const xm = (x0 + x1) * 0.5;
      const sag = 0.14;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x0, o.yRail - 0.01, o.zRail + 0.02),
        new THREE.Vector3(xm, o.yRail - sag, o.zRail + 0.04),
        new THREE.Vector3(x1, o.yRail - 0.01, o.zRail + 0.02)
      ]);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.0055, 5, false), wireMat));

      // 5 warm glowing bulbs per span
      for (let b = 1; b <= 5; b++) {
        const u = b / 6;
        const pt = curve.getPoint(u);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 6), bulbMat);
        bulb.position.set(pt.x, pt.y - 0.022, pt.z);
        group.add(bulb);
        if (makeGlowSprite) {
          const halo = makeGlowSprite('#ffd588', 0.24, 0.42);
          halo.position.copy(bulb.position);
          group.add(halo);
          bulbs.push({ h: halo, ph: i * 1.7 + b * 0.9 });
        }
      }
    }

    // 2. Graduation Bachelor Cap (学士帽) + Golden Tassel + Crimson-Ribbon Diploma Scroll on top of moving box
    const gradGroup = new THREE.Group();
    gradGroup.position.set(o.boxTop[0], o.boxTop[1], o.boxTop[2]);
    const capMat = makeToon('#242c44', { emissive: '#141a2e', emissiveIntensity: 0.22 });
    const goldMat = makeToon('#f6cb64', { emissive: '#6e4e18', emissiveIntensity: 0.28 });
    const scrollMat = makeToon('#fbf5e8');
    const redRibMat = makeToon('#cf464e', { emissive: '#581a20', emissiveIntensity: 0.22 });

    const capBase = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.075, 14), capMat);
    capBase.position.set(-0.08, 0.038, 0.02);
    const capBoard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.24), capMat);
    capBoard.position.set(-0.08, 0.082, 0.02);
    capBoard.rotation.y = 0.42;
    const capBtn = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), goldMat);
    capBtn.position.set(-0.08, 0.094, 0.02);
    const tasselCord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.14, 6), goldMat);
    tasselCord.position.set(0.01, 0.055, 0.09);
    tasselCord.rotation.z = -0.35;
    const tasselTip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.052, 8), goldMat);
    tasselTip.position.set(0.038, 0.005, 0.095);
    gradGroup.add(capBase, capBoard, capBtn, tasselCord, tasselTip);

    // Rolled Diploma Scroll tied with crimson silk ribbon resting visibly beside the graduation cap
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.30, 14).rotateZ(Math.PI / 2), scrollMat);
    scroll.position.set(0.11, 0.032, 0.11);
    scroll.rotation.y = -0.28;
    const scrollBand = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.0085, 6, 16), redRibMat);
    scrollBand.position.copy(scroll.position);
    scrollBand.rotation.y = -0.28 + Math.PI / 2;
    const scrollTail = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.006, 0.085), redRibMat);
    scrollTail.position.set(0.12, 0.014, 0.16);
    scrollTail.rotation.y = 0.25;
    gradGroup.add(scroll, scrollBand, scrollTail);
    group.add(gradGroup);

    // Warm starlight glow inside the glass sea-breeze wishing bottle beside the moving boxes
    if (makeGlowSprite) {
      const bottleGlow = makeGlowSprite('#ffe8a4', 0.36, 0.42);
      bottleGlow.position.set(o.boxTop[0] + 0.56, 0.22, o.boxTop[2] + 0.18);
      group.add(bottleGlow);
      bulbs.push({ h: bottleGlow, ph: 4.2, baseScale: 0.36 });
    }

    // 3. Potted Qingdao Blue Hydrangeas (自然错落摆放的青岛初夏盆栽蓝绣球)
    const potMat = makeToon('#b86854', { emissive: '#42201a', emissiveIntensity: 0.16 });
    const leafMat = makeToon('#4d8c62');
    const hydCols = ['#84c6e8', '#a6daf4', '#72b6df', '#c4e6f8'];
    function addHydrangeaPot(px, pz, sc) {
      const p = new THREE.Group();
      p.position.set(px, 0, pz);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.24, 12), potMat);
      pot.position.y = 0.12;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.165, 0.04, 12), potMat);
      rim.position.y = 0.23;
      p.add(pot, rim);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.085, 1), leafMat);
        lf.scale.set(1.2, 0.7, 1.2);
        lf.position.set(Math.cos(a) * 0.11, 0.30, Math.sin(a) * 0.11);
        p.add(lf);
      }
      [[0, 0.42, 0, 0.105], [-0.10, 0.36, 0.07, 0.085], [0.10, 0.37, -0.05, 0.088], [0.02, 0.36, 0.10, 0.075]].forEach(function (bl, idx) {
        const f = new THREE.Mesh(new THREE.IcosahedronGeometry(bl[3], 1), makeToon(hydCols[idx % hydCols.length], { emissive: '#284a62', emissiveIntensity: 0.18 }));
        f.position.set(bl[0], bl[1], bl[2]);
        p.add(f);
      });
      p.scale.setScalar(sc || 1.0);
      group.add(p);
    }
    addHydrangeaPot(-0.98, o.zRail + 0.36, 0.96);
    addHydrangeaPot(1.32, o.zRail + 0.34, 1.04);

    // 4. Vintage Brass & Wood Coastal Telescope (观海望远镜) looking toward Lighthouse & Tangdao Bay
    const scope = new THREE.Group();
    scope.position.set(-0.68, 0, o.zRail + 0.48);
    const woodMat = makeToon('#7a533c');
    const brassMat = makeToon('#e4be72', { emissive: '#62481a', emissiveIntensity: 0.24 });
    for (let l = 0; l < 3; l++) {
      const a = (l / 3) * Math.PI * 2 + 0.3;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.010, 0.98, 6), woodMat);
      leg.position.set(Math.cos(a) * 0.14, 0.45, Math.sin(a) * 0.14);
      leg.rotation.set(-Math.sin(a) * 0.28, 0, Math.cos(a) * 0.28);
      scope.add(leg);
    }
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.024, 0.56, 12).rotateX(Math.PI / 2), brassMat);
    tube.position.set(0, 0.96, 0);
    tube.rotation.set(0.14, 0.32, 0);
    scope.add(tube);
    group.add(scope);

    return {
      group: group,
      update: function (time) {
        for (let i = 0; i < bulbs.length; i++) {
          const b = bulbs[i];
          const tw = 0.78 + 0.22 * Math.sin(time * 2.1 + b.ph);
          b.h.material.opacity = 0.44 * tw;
          b.h.scale.setScalar((b.baseScale || 0.24) * (0.94 + 0.08 * tw));
        }
      }
    };
  }

  /**
   * 石大南门迎风飘扬礼仪彩旗与柱头暖光宫灯（createCeremonialFlags）
   */
  function createCeremonialFlags(THREE, makeToon, makeGlowSprite, opts) {
    const o = Object.assign({
      gateZ: -70,
      avenueZ: [-48, -56, -63]
    }, opts || {});

    const group = new THREE.Group();
    const poleMat = makeToon('#e2dcd0');
    const goldMat = new THREE.MeshBasicMaterial({ color: '#ffe094' });
    const redFlagMat = makeToon('#cc4248', { emissive: '#581a20', emissiveIntensity: 0.24, side: THREE.DoubleSide });
    const blueFlagMat = makeToon('#2c6e9e', { emissive: '#143452', emissiveIntensity: 0.24, side: THREE.DoubleSide });
    const flags = [];

    o.avenueZ.forEach(function (zPos, idx) {
      for (let side = -1; side <= 1; side += 2) {
        const px = side * 7.6;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.4, 8), poleMat);
        pole.position.set(px, 2.7, zPos);
        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), goldMat);
        finial.position.set(px, 5.45, zPos);
        group.add(pole, finial);

        const geo = new THREE.PlaneGeometry(1.15, 2.25, 6, 4);
        geo.translate(side * -0.62, 0, 0);
        const pos = geo.attributes.position;
        const base = new Float32Array(pos.array);
        const flag = new THREE.Mesh(geo, idx % 2 === 0 ? redFlagMat : blueFlagMat);
        flag.position.set(px, 4.1, zPos);
        group.add(flag);
        flags.push({ pos: pos, base: base, ph: idx * 1.4 + side * 0.8 });
      }
    });

    // Warm ceremonial lanterns atop South Gate main flanking columns
    if (makeGlowSprite) {
      [-8.7, 8.7].forEach(function (lx) {
        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), goldMat);
        lantern.position.set(lx, 9.65, o.gateZ + 0.5);
        const glow = makeGlowSprite('#ffd98c', 5.2, 0.45);
        glow.position.copy(lantern.position);
        group.add(lantern, glow);
      });
    }

    return {
      group: group,
      update: function (time) {
        for (let i = 0; i < flags.length; i++) {
          const fl = flags[i];
          const arr = fl.pos.array;
          const b = fl.base;
          for (let k = 0; k < fl.pos.count; k++) {
            const bx = b[k * 3], by = b[k * 3 + 1], bz = b[k * 3 + 2];
            const dist = Math.abs(bx);
            arr[k * 3 + 2] = bz + Math.sin(time * 3.8 - dist * 3.2 + fl.ph) * 0.14 * dist;
          }
          fl.pos.needsUpdate = true;
        }
      }
    };
  }

  /**
   * 3D 曲面新海诚手绘原画天幕（createPaintedSkyBackdrop）
   * 将 Nano Banana 定制天空原画无缝贴合在远景曲面圆弧天穹上，边缘平滑渐隐融入原天空渐变，零接缝且保留 100% 实时 3D 交互！
   */
  function createPaintedSkyBackdrop(THREE, dataUrl, opts) {
    const o = Object.assign({
      radius: 490,
      height: 220,
      yCenter: 74,
      thetaStart: Math.PI * 0.62,
      thetaLength: Math.PI * 0.76,
      opacity: 0.72,
      tint: '#ffffff'
    }, opts || {});

    const group = new THREE.Group();
    if (!dataUrl) return { group: group };

    const cvs = document.createElement('canvas');
    cvs.width = 1280;
    cvs.height = 512;
    const ctx = cvs.getContext('2d');
    const tex = new THREE.CanvasTexture(cvs);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;

    const uniforms = {
      tMap: { value: tex },
      uOpacity: { value: 0.0 },
      uTargetOpacity: { value: o.opacity },
      uTint: { value: new THREE.Color(o.tint) }
    };

    const img = new Image();
    img.onload = function () {
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      ctx.drawImage(img, 0, 0, cvs.width, cvs.height);
      tex.needsUpdate = true;
      uniforms.uOpacity.value = o.opacity;
    };
    img.src = dataUrl;

    const mat = new THREE.ShaderMaterial({
      uniforms: uniforms,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      fog: false,
      vertexShader: [
        'varying vec2 vUv;',
        'void main(){',
        '  vUv = uv;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D tMap;',
        'uniform float uOpacity;',
        'uniform vec3 uTint;',
        'varying vec2 vUv;',
        'void main(){',
        '  // Flip X for BackSide cylinder viewing from inside',
        '  vec2 uv = vec2(1.0 - vUv.x, vUv.y);',
        '  vec3 col = texture2D(tMap, uv).rgb * uTint;',
        '  float edgeX = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);',
        '  float edgeBot = smoothstep(0.0, 0.20, vUv.y);',
        '  float edgeTop = smoothstep(1.0, 0.72, vUv.y);',
        '  float a = edgeX * edgeBot * edgeTop * uOpacity;',
        '  if(a < 0.005) discard;',
        '  gl_FragColor = vec4(col, a);',
        '  #include <colorspace_fragment>',
        '}'
      ].join('\n')
    });

    const geo = new THREE.CylinderGeometry(o.radius, o.radius, o.height, 48, 1, true, o.thetaStart, o.thetaLength);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = o.yCenter;
    mesh.renderOrder = -9;
    mesh.frustumCulled = false;
    group.add(mesh);

    return { group: group, uniforms: uniforms };
  }

  /**
   * 唐岛湾青岛花岗岩滨海护岸长堤与观海路灯步道 (createCoastalSeawall)
   * 清晰界定校园陆地与唐岛湾海域的海岸线，彻底杜绝海面穿模或浮空，增添真实海滨建筑尺度感
   */
  function createCoastalSeawall(THREE, toonMat, glowTex, opts) {
    const o = Object.assign({
      width: 960,
      z: -206,
      y: 0,
      wallColor: '#8d8798',
      wetColor: '#485768',
      capColor: '#d9cbbd',
      walkColor: '#b7a9a2',
      lampCount: 22,
      lampSpan: 520,
      lampHeight: 5.2,
      lampGlow: 0.65,
      lampColor: '#ffdfa4'
    }, opts || {});

    const group = new THREE.Group();
    group.position.set(0, o.y, o.z);

    // 1. Dark wet tidal stone foundation wall dipping below sea surface
    const wetWall = new THREE.Mesh(
      new THREE.BoxGeometry(o.width, 3.0, 3.6),
      toonMat(o.wetColor)
    );
    wetWall.position.set(0, -0.7, 0);
    group.add(wetWall);

    // 2. Main dressed granite seawall face
    const mainWall = new THREE.Mesh(
      new THREE.BoxGeometry(o.width, 1.5, 3.2),
      toonMat(o.wallColor)
    );
    mainWall.position.set(0, 0.85, 0.3);
    group.add(mainWall);

    // 3. Warm Qingdao granite coping stone ledge + low seawall parapet
    const coping = new THREE.Mesh(
      new THREE.BoxGeometry(o.width, 0.45, 3.8),
      toonMat(o.capColor)
    );
    coping.position.set(0, 1.72, 0.35);
    group.add(coping);

    const parapet = new THREE.Mesh(
      new THREE.BoxGeometry(o.width, 0.85, 0.55),
      toonMat(o.capColor)
    );
    parapet.position.set(0, 2.25, -1.05);
    group.add(parapet);

    // 4. Seaside boardwalk promenade strip behind seawall
    const promenade = new THREE.Mesh(
      new THREE.BoxGeometry(o.width, 0.4, 9.5),
      toonMat(o.walkColor)
    );
    promenade.position.set(0, 0.25, 6.4);
    group.add(promenade);

    // 5. Spaced coastal promenade streetlamps with warm amber glow
    const poleMat = toonMat('#323c4e');
    const bulbMat = new THREE.MeshBasicMaterial({ color: o.lampColor, fog: false });
    const lampCount = Math.max(2, o.lampCount);
    const poleGeo = new THREE.CylinderGeometry(0.14, 0.20, o.lampHeight, 6);
    const globeGeo = new THREE.SphereGeometry(0.42, 8, 6);
    const halos = [];

    for (let i = 0; i < lampCount; i++) {
      const f = lampCount === 1 ? 0.5 : i / (lampCount - 1);
      const lx = (f - 0.5) * o.lampSpan;
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(lx, 1.85 + o.lampHeight * 0.5, 0.6);
      group.add(pole);

      const globe = new THREE.Mesh(globeGeo, bulbMat);
      globe.position.set(lx, 1.85 + o.lampHeight + 0.25, 0.6);
      group.add(globe);

      if (typeof glowTex === 'function' && o.lampGlow > 0.01) {
        const sp = glowTex(o.lampColor, 5.4, o.lampGlow);
        sp.position.set(lx, 1.85 + o.lampHeight + 0.25, 0.6);
        group.add(sp);
        halos.push(sp);
      }
    }

    return {
      group: group,
      update: function (t) {
        for (let i = 0; i < halos.length; i++) {
          halos[i].material.opacity = o.lampGlow * (0.88 + 0.12 * Math.sin(t * 2.1 + i * 1.3));
        }
      }
    };
  }

  global.OceanElements = {
    createOceanSurface: createOceanSurface,
    createCoastalSeawall: createCoastalSeawall,
    createAnimeClouds: createAnimeClouds,
    createCoastalLighthouse: createCoastalLighthouse,
    createSeagullFlock: createSeagullFlock,
    createZhanqiaoPier: createZhanqiaoPier,
    createSailboats: createSailboats,
    createConchShellProp: createConchShellProp,
    createGraduateFigure: createGraduateFigure,
    createSunGodRays: createSunGodRays,
    createMeteorShower: createMeteorShower,
    createRainRipples: createRainRipples,
    createRooftopAtmosphereProps: createRooftopAtmosphereProps,
    createCeremonialFlags: createCeremonialFlags,
    createPaintedSkyBackdrop: createPaintedSkyBackdrop
  };
})(window);
