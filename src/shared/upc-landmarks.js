/**
 * 潮汐来信 · TideLetter (中国石油大学（华东）· 唐岛湾校园版)
 * 中国石油大学（华东）博物馆级 3D 建筑与文化地标建模库 (src/shared/upc-landmarks.js)
 *
 * 包含高精细度二次元美术渲染 3D 模型与程序化建筑纹理：
 *  1. createCreatingSunSculpture — 《创造太阳》雕塑（八角星芒大理石广场 + 书卷流线基座 + 镀金高光双臂 + GLSL 炽烈旭日核 + 旋转日冕星芒 + 升腾金辉粒子）
 *  2. createPumpjack             — 石油大学特色游梁式抽油机「磕头机」（工字钢游梁 + 交叉桁架A型钢架 + 检修爬梯 + 安全围栏 + 手轮采油树 + 实时曲柄连杆抽采动画）
 *  3. createLectureHallComplex   — 石大讲堂群（程序化红砖肌理 + 古典柱础柱头礼仪柱廊 + 拱形玻璃大厅窗 + 阶梯玻璃穹顶 + 暖光翼楼）
 *  4. createTerracedLibrary      — 石大依山面海退台式图书馆（程序化幕墙书架阅览灯纹理 + 檐下金光灯带 + 肋拱玻璃采光穹顶 + 退台绿植露台）
 *  5. createMottoStone           — 「惟真惟实」花岗岩校训石（双层花坛绿篱台基 + 篆刻印章高清书法纹理 + 精雕倒角碑体）
 *  6. createUPCGatePlaqueTexture — 中国石油大学（华东）南门描金回纹校名牌匾高清纹理
 */
(function (global) {
  'use strict';

  // --- 程序化建筑纹理辅助工厂 ---
  function createLibraryGlassTexture(THREE, warmMode) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 192;
    const g = c.getContext('2d');

    // Interior warm reading hall or cool twilight sky glass gradient
    const bg = g.createLinearGradient(0, 0, 0, 192);
    if (warmMode) {
      bg.addColorStop(0, '#4f6e92');
      bg.addColorStop(0.28, '#90a4b4');
      bg.addColorStop(0.52, '#f6cf8e');
      bg.addColorStop(0.85, '#ffdf9e');
      bg.addColorStop(1, '#d69c60');
    } else {
      bg.addColorStop(0, '#5a8eb8');
      bg.addColorStop(0.45, '#86bdd9');
      bg.addColorStop(0.78, '#c2dce8');
      bg.addColorStop(1, '#f4d3a4');
    }
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 192);

    // Subtle interior bookshelves & warm pendant lights behind glass
    for (let bay = 0; bay < 16; bay++) {
      const bx = bay * 32;
      if (warmMode || bay % 3 === 1) {
        // Warm glow cone from ceiling reading lamps
        const rg = g.createRadialGradient(bx + 16, 48, 2, bx + 16, 78, 30);
        rg.addColorStop(0, 'rgba(255, 246, 210, 0.72)');
        rg.addColorStop(0.55, 'rgba(255, 212, 134, 0.28)');
        rg.addColorStop(1, 'rgba(255, 200, 120, 0)');
        g.fillStyle = rg;
        g.fillRect(bx, 18, 32, 160);

        // Tiny silhouette bookshelves on lower half
        g.fillStyle = warmMode ? 'rgba(116, 72, 46, 0.36)' : 'rgba(42, 68, 96, 0.28)';
        g.fillRect(bx + 5, 118, 22, 64);
        g.fillStyle = 'rgba(255, 236, 188, 0.45)';
        for (let row = 0; row < 3; row++) {
          g.fillRect(bx + 7, 126 + row * 18, 18, 4);
        }
      }
    }

    // Diagonal sky reflection sheen across glass facade
    const sheen = g.createLinearGradient(0, 0, 512, 192);
    sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
    sheen.addColorStop(0.28, 'rgba(255,255,255,0.03)');
    sheen.addColorStop(0.42, 'rgba(255,244,225,0.28)');
    sheen.addColorStop(0.55, 'rgba(255,255,255,0.02)');
    sheen.addColorStop(1, 'rgba(255,236,204,0.16)');
    g.fillStyle = sheen;
    g.fillRect(0, 0, 512, 192);

    // Crisp anodized architectural vertical mullions & horizontal transoms
    g.fillStyle = 'rgba(34, 46, 66, 0.72)';
    for (let x = 0; x <= 512; x += 32) {
      g.fillRect(x - 1, 0, 3, 192);
    }
    g.fillRect(0, 0, 512, 5);
    g.fillRect(0, 92, 512, 4);
    g.fillRect(0, 186, 512, 6);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function createBrickMasonryTexture(THREE, baseHex) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#dfd0be'; // warm cream mortar
    g.fillRect(0, 0, 256, 256);

    const col = new THREE.Color(baseHex || '#b9584d');
    const r0 = Math.round(col.r * 255), g0 = Math.round(col.g * 255), b0 = Math.round(col.b * 255);
    const bh = 16, bw = 32;
    for (let row = 0; row < 16; row++) {
      const off = (row % 2) * (bw / 2);
      for (let bx = -bw; bx < 256 + bw; bx += bw) {
        const hash = ((row * 37 + bx * 13) & 31) - 16;
        const r = Math.min(255, Math.max(0, r0 + hash));
        const gr = Math.min(255, Math.max(0, g0 + Math.round(hash * 0.7)));
        const bl = Math.min(255, Math.max(0, b0 + Math.round(hash * 0.6)));
        g.fillStyle = 'rgb(' + r + ',' + gr + ',' + bl + ')';
        g.fillRect(bx + off + 1, row * bh + 1, bw - 2, bh - 2);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    return tex;
  }

  function createArchedFoyerTexture(THREE, glassHex) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0, glassHex || '#698bb0');
    bg.addColorStop(0.55, '#84a4c4');
    bg.addColorStop(1, '#3b4f6e');
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);

    // 5 Grand arched illuminated auditorium bays
    for (let i = 0; i < 5; i++) {
      const cx = 56 + i * 100;
      const bw = 76;
      g.save();
      g.beginPath();
      g.moveTo(cx - bw / 2, 242);
      g.lineTo(cx - bw / 2, 74);
      g.arc(cx, 74, bw / 2, Math.PI, 0, false);
      g.lineTo(cx + bw / 2, 242);
      g.closePath();

      const wg = g.createLinearGradient(cx, 36, cx, 242);
      wg.addColorStop(0, '#ffe8b4');
      wg.addColorStop(0.52, '#ffd082');
      wg.addColorStop(1, '#e89d58');
      g.fillStyle = wg;
      g.fill();

      g.lineWidth = 5;
      g.strokeStyle = '#efe2d0';
      g.stroke();

      // Mullion grid inside each arch
      g.strokeStyle = 'rgba(54, 42, 46, 0.55)';
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(cx, 36); g.lineTo(cx, 242);
      g.moveTo(cx - bw / 2, 118); g.lineTo(cx + bw / 2, 118);
      g.moveTo(cx - bw / 2, 180); g.lineTo(cx + bw / 2, 180);
      g.stroke();
      g.restore();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  /**
   * 1. 《创造太阳》雕塑 — 中国石油大学（华东）光华大道标志性女神雕塑（严格还原唐大禧原著与官方校徽造型）
   *    大地与书本基座 + 左侧阶梯石油输油管道框架 + 放射短管道炽烈旭日 + 右侧昂首托举管道与光芒的雕塑女神
   */
  function createCreatingSunSculpture(THREE, makeToon, makeGlowSprite, opts) {
    const o = Object.assign({
      scale: 1.0,
      sunGlow: 0.54,
      bronzeColor: '#6c422c',
      goldColor: '#ffd478'
    }, opts || {});

    const group = new THREE.Group();

    const graniteMat = makeToon('#d6cec4', { emissive: '#3a3438', emissiveIntensity: 0.14 });
    const darkStoneMat = makeToon('#484658', { emissive: '#1c1a28', emissiveIntensity: 0.20 });
    const bronzeDarkMat = makeToon('#4a2d1f', { emissive: '#28150d', emissiveIntensity: 0.22 });
    const bronzeMat = makeToon(o.bronzeColor, { emissive: '#3d2214', emissiveIntensity: 0.24 });
    const bronzeLightMat = makeToon('#a87448', { emissive: '#58381b', emissiveIntensity: 0.28 });
    const pipeMetalMat = makeToon('#7a4e34', { emissive: '#422616', emissiveIntensity: 0.24 });
    const gildedTrimMat = new THREE.MeshBasicMaterial({ color: '#ffd984' });
    const hedgeMat = makeToon('#4f8f64', { emissive: '#1d3b28', emissiveIntensity: 0.15 });
    const ringMat = new THREE.MeshBasicMaterial({
      color: o.goldColor,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    function addPipe(pA, pB, r, mat) {
      const a = new THREE.Vector3(pA[0], pA[1], pA[2] || 0);
      const b = new THREE.Vector3(pB[0], pB[1], pB[2] || 0);
      const len = a.distanceTo(b);
      if (len < 0.001) return null;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat || pipeMetalMat);
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      group.add(m);
      return m;
    }

    function addJoint(pt, r, mat) {
      const j = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat || bronzeLightMat);
      j.position.set(pt[0], pt[1], pt[2] || 0);
      group.add(j);
      return j;
    }

    // --- A. 仪式感三层花岗岩广场台基 + 金色星盘与绿篱 ---
    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 5.6, 0.42, 8), darkStoneMat);
    step1.position.y = 0.21;
    group.add(step1);

    const step2 = new THREE.Mesh(new THREE.CylinderGeometry(4.15, 4.55, 0.56, 8), graniteMat);
    step2.position.y = 0.70;
    group.add(step2);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.05, 2.5), darkStoneMat);
    plinth.position.set(-0.1, 1.48, 0);
    group.add(plinth);

    const collar = new THREE.Mesh(new THREE.BoxGeometry(7.35, 0.12, 2.64), gildedTrimMat);
    collar.position.set(-0.1, 2.04, 0);
    group.add(collar);

    // Inlaid golden compass plaza ring + 8 radial meridian lines
    const baseRing = new THREE.Mesh(
      new THREE.RingGeometry(5.2, 5.65, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#ffda8c', transparent: true, opacity: 0.40, side: THREE.DoubleSide, depthWrite: false })
    );
    baseRing.position.y = 0.05;
    group.add(baseRing);

    const compassMat = new THREE.MeshBasicMaterial({
      color: '#ffe09c', transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const ray = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 2.3).rotateX(-Math.PI / 2), compassMat);
      ray.position.set(Math.sin(a) * 6.65, 0.05, Math.cos(a) * 6.65);
      ray.rotation.y = a;
      group.add(ray);
    }

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.14;
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.60, 0), hedgeMat);
      bush.scale.set(1.2, 0.65, 1.2);
      bush.position.set(Math.sin(a) * 5.95, 0.34, Math.cos(a) * 5.95);
      group.add(bush);
    }

    // --- B. 左侧「大地与书本」工业雕塑底座（还原校徽中阶梯岩石与折角书卷体块） ---
    const earthMain = new THREE.Mesh(new THREE.BoxGeometry(3.3, 2.25, 1.48), bronzeDarkMat);
    earthMain.position.set(-1.65, 3.22, 0);
    group.add(earthMain);

    const earthTop = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.55, 1.56), bronzeMat);
    earthTop.position.set(-1.95, 4.46, 0.04);
    group.add(earthTop);

    // Sculpted diagonal book-page relief groove on front face of left base (铸铜浮雕书卷折角，和谐不突兀)
    const bookV = new THREE.Mesh(new THREE.BoxGeometry(0.20, 1.05, 0.16), bronzeLightMat);
    bookV.position.set(-2.32, 3.30, 0.72);
    bookV.rotation.z = 0.32;
    group.add(bookV);
    const bookH = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.19, 0.16), bronzeLightMat);
    bookH.position.set(-1.72, 2.86, 0.72);
    bookH.rotation.z = 0.20;
    group.add(bookH);

    // Connecting earth step between industrial base and Goddess stride
    const earthStep = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.65, 1.26), bronzeMat);
    earthStep.position.set(0.35, 3.05, -0.04);
    group.add(earthStep);

    // --- C. 左侧与顶部标志性「石油输油管道」几何框架 ---
    const sunX = -1.15;
    const sunY = 10.15;
    const pipeR = 0.20;
    const pipeSubR = 0.145;

    // 1. Main upper horizontal cross-beam pipeline: from far left (-3.55) through the Sun to Goddess's raised hands (+3.38)
    addPipe([-3.55, sunY, 0], [3.38, sunY, 0], pipeR, pipeMetalMat);
    addJoint([-3.55, sunY, 0], pipeR * 1.15, bronzeLightMat);
    addJoint([3.38, sunY, 0], pipeR * 1.05, bronzeLightMat);

    // Subtle gilded highlight rail along front of top beam
    addPipe([-3.50, sunY + 0.06, 0.16], [3.32, sunY + 0.06, 0.16], 0.045, gildedTrimMat);

    // 2. Left outer stepped Z-shaped oil pipeline: base -> up -> jog left -> up to top-left elbow
    addPipe([-0.92, 4.35, 0], [-0.92, 5.95, 0], pipeSubR, pipeMetalMat);
    addJoint([-0.92, 5.95, 0], pipeSubR * 1.15, bronzeLightMat);
    addPipe([-0.92, 5.95, 0], [-3.55, 5.95, 0], pipeSubR, pipeMetalMat);
    addJoint([-3.55, 5.95, 0], pipeSubR * 1.15, bronzeLightMat);
    addPipe([-3.55, 5.95, 0], [-3.55, sunY, 0], pipeR * 0.92, pipeMetalMat);

    // 3. Central vertical riser pipe feeding straight up from base into the Created Sun
    addPipe([sunX, 4.35, 0], [sunX, sunY, 0], pipeR * 0.95, pipeMetalMat);

    // 4. Inner stepped secondary oil manifold pipes (giving the authentic complex pipeline rhythm of the emblem)
    addPipe([-1.72, 4.35, 0.12], [-1.72, 5.25, 0.12], pipeSubR * 0.85, bronzeLightMat);
    addJoint([-1.72, 5.25, 0.12], pipeSubR, bronzeLightMat);
    addPipe([-1.72, 5.25, 0.12], [-0.65, 5.25, 0.12], pipeSubR * 0.85, bronzeLightMat);
    addJoint([-0.65, 5.25, 0.12], pipeSubR, bronzeLightMat);
    addPipe([-0.65, 5.25, 0.12], [-0.65, 6.45, 0.12], pipeSubR * 0.85, bronzeLightMat);
    addJoint([-0.65, 6.45, 0.12], pipeSubR, bronzeLightMat);
    addPipe([-0.65, 6.45, 0.12], [-3.05, 6.45, 0.12], pipeSubR * 0.80, bronzeLightMat);

    // 5. Right-side triangular crest fin above the horizontal pipe + 5 radiating energy rays/short pipes above Goddess's palms
    const crestFinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.52, sunY + 0.10, 0),
      new THREE.Vector3(1.66, sunY + 0.98, 0),
      new THREE.Vector3(2.22, sunY + 0.34, 0),
      new THREE.Vector3(2.58, sunY + 0.10, 0)
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(crestFinCurve, 14, 0.13, 8, false), bronzeLightMat));

    const fanAngles = [-2.28, -2.02, -1.78, -1.55, -1.32];
    const fanLengths = [1.18, 1.32, 1.36, 1.24, 1.05];
    for (let i = 0; i < fanAngles.length; i++) {
      const a = fanAngles[i];
      const fx0 = 2.08 + i * 0.28;
      const fy0 = sunY - 0.12;
      const fx1 = fx0 + Math.cos(a) * fanLengths[i];
      const fy1 = fy0 + Math.sin(a) * fanLengths[i];
      addPipe([fx0, fy0, 0], [fx1, fy1, 0], 0.11, i % 2 === 0 ? bronzeLightMat : gildedTrimMat);
    }

    // --- D. 右侧标志性「创造太阳女神」雕塑主体（昂首挺立、衣袂飘扬、双臂高举托起管道与光芒） ---
    const goddess = new THREE.Group();
    group.add(goddess);

    // 1. Heroic sculpted standing legs & stride stance (x ~ +1.52..+2.58, y = 2.05..4.68)
    const legLeftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.52, 2.05, 0.08),
      new THREE.Vector3(1.64, 3.25, 0.12),
      new THREE.Vector3(1.88, 4.65, 0.06)
    ]);
    goddess.add(new THREE.Mesh(new THREE.TubeGeometry(legLeftCurve, 14, 0.34, 10, false), bronzeMat));

    const legRightCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.58, 2.05, -0.06),
      new THREE.Vector3(2.44, 3.28, 0.04),
      new THREE.Vector3(2.26, 4.68, 0.02)
    ]);
    goddess.add(new THREE.Mesh(new THREE.TubeGeometry(legRightCurve, 14, 0.35, 10, false), bronzeMat));

    // 2. Sculptural wind-swept pleated gown & flowing drapery sweeping left across hips (优雅女神裙摆与动感衣褶)
    const hipBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.92, 1.85, 14), bronzeMat);
    hipBlock.position.set(2.05, 5.05, 0.04);
    hipBlock.scale.set(1.06, 1.0, 0.76);
    hipBlock.rotation.z = 0.09;
    goddess.add(hipBlock);

    // 4 dynamic sweeping drapery folds flowing down-left from the Goddess's waist toward the Earth base
    const drapeSpecs = [
      [[2.55, 5.55, 0.16], [1.45, 5.05, 0.24], [0.22, 4.55, 0.16]],
      [[2.48, 4.88, 0.22], [1.32, 4.38, 0.28], [0.08, 3.92, 0.18]],
      [[2.35, 4.22, 0.18], [1.28, 3.78, 0.22], [0.35, 3.35, 0.12]],
      [[2.18, 5.88, -0.14], [1.18, 5.42, -0.18], [0.32, 4.92, -0.12]]
    ];
    for (let i = 0; i < drapeSpecs.length; i++) {
      const pts = drapeSpecs[i].map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); });
      const curve = new THREE.CatmullRomCurve3(pts);
      goddess.add(new THREE.Mesh(
        new THREE.TubeGeometry(curve, 16, i === 0 ? 0.25 : 0.20, 8, false),
        i % 2 === 0 ? bronzeLightMat : bronzeMat
      ));
      if (i < 2) {
        const gPts = drapeSpecs[i].map(function (p) { return new THREE.Vector3(p[0], p[1] + 0.09, p[2] + 0.13); });
        goddess.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gPts), 14, 0.042, 6, false), bronzeLightMat));
      }
    }

    // 3. Slender graceful arched waist & sculpted shoulders (y = 5.85..7.65)
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.44, 1.02, 14), bronzeDarkMat);
    waist.position.set(2.04, 6.26, 0.04);
    waist.scale.set(0.95, 1.0, 0.68);
    waist.rotation.z = -0.06;
    goddess.add(waist);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.46, 1.02, 14), bronzeMat);
    chest.position.set(2.06, 7.10, 0.06);
    chest.scale.set(1.06, 1.0, 0.72);
    goddess.add(chest);

    // Sculpted neck & classical upturned head gazing proudly skyward
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.48, 10), bronzeLightMat);
    neck.position.set(2.06, 7.78, 0.06);
    goddess.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), bronzeLightMat);
    head.position.set(2.06, 8.26, 0.08);
    head.scale.set(0.88, 1.08, 0.94);
    head.rotation.x = -0.18;
    goddess.add(head);

    // Wind-swept sculptural hair bun / flowing crest behind head
    const hairCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.08, 8.58, -0.02),
      new THREE.Vector3(1.80, 8.32, -0.22),
      new THREE.Vector3(1.52, 7.72, -0.28)
    ]);
    goddess.add(new THREE.Mesh(new THREE.TubeGeometry(hairCurve, 12, 0.22, 8, false), bronzeDarkMat));

    // 4. Sculptural billowing wind-cape / ribbon looping left behind Goddess's upper arm (还原校徽女神左侧弧形飘带)
    const ribbonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.68, 7.55, -0.08),
      new THREE.Vector3(0.95, 7.82, -0.14),
      new THREE.Vector3(0.88, 6.92, -0.06),
      new THREE.Vector3(1.48, 6.28, 0.04)
    ]);
    goddess.add(new THREE.Mesh(new THREE.TubeGeometry(ribbonCurve, 18, 0.22, 8, false), bronzeMat));

    // 5. Left Arm (inner arm): stretched STRAIGHT UP skyward lifting the top main oil pipeline!
    const armLeftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.60, 7.42, 0.06),
      new THREE.Vector3(1.54, 8.55, 0.08),
      new THREE.Vector3(1.62, 9.75, 0.04),
      new THREE.Vector3(1.74, sunY - 0.14, 0.0)
    ]);
    goddess.add(new THREE.Mesh(new THREE.TubeGeometry(armLeftCurve, 18, 0.21, 10, false), bronzeLightMat));

    const palmL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.34), gildedTrimMat);
    palmL.position.set(1.74, sunY - 0.18, 0);
    goddess.add(palmL);

    // 6. Right Arm (outer arm): sweeping gracefully outward & raised upward cradling the radiant energy rays!
    const armRightCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.56, 7.42, 0.06),
      new THREE.Vector3(3.04, 7.98, 0.08),
      new THREE.Vector3(3.16, 8.85, 0.06),
      new THREE.Vector3(3.14, 9.48, 0.02)
    ]);
    goddess.add(new THREE.Mesh(new THREE.TubeGeometry(armRightCurve, 18, 0.21, 10, false), bronzeLightMat));

    const palmR = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.20, 0.34), gildedTrimMat);
    palmR.position.set(3.14, 9.52, 0.02);
    palmR.rotation.z = -0.22;
    goddess.add(palmR);

    // Subtle sunlit gold rim along the Goddess's raised arm
    const armRimR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.62, 7.50, 0.22),
      new THREE.Vector3(3.12, 8.05, 0.22),
      new THREE.Vector3(3.22, 9.40, 0.16)
    ]);
    goddess.add(new THREE.Mesh(new THREE.TubeGeometry(armRimR, 14, 0.048, 6, false), gildedTrimMat));

    // --- E. 左上方「创造的太阳」GLSL 炽烈日核 + 14 根标志性放射短管道光芒 ---
    const sunUniforms = { uTime: { value: 0 } };
    const sunShaderMat = new THREE.ShaderMaterial({
      uniforms: sunUniforms,
      fog: false,
      vertexShader: [
        'varying vec3 vNorm;',
        'varying vec3 vViewPos;',
        'varying vec3 vLocal;',
        'void main(){',
        '  vLocal = position;',
        '  vNorm = normalize(normalMatrix * normal);',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  vViewPos = -mv.xyz;',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime;',
        'varying vec3 vNorm;',
        'varying vec3 vViewPos;',
        'varying vec3 vLocal;',
        'void main(){',
        '  vec3 N = normalize(vNorm);',
        '  vec3 V = normalize(vViewPos);',
        '  float ndv = clamp(dot(N, V), 0.0, 1.0);',
        '  float swirl = sin(vLocal.y * 5.0 - uTime * 2.2 + sin(vLocal.x * 4.0 + uTime * 1.4)) * 0.5 + 0.5;',
        '  vec3 core = mix(vec3(1.0, 0.74, 0.30), vec3(1.0, 0.94, 0.66), swirl * 0.55 + ndv * 0.45);',
        '  float fresnel = pow(1.0 - ndv, 2.0);',
        '  vec3 col = mix(core, vec3(1.0, 0.99, 0.92), fresnel * 0.80);',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });
    const sunCore = new THREE.Mesh(new THREE.SphereGeometry(1.12, 28, 22), sunShaderMat);
    sunCore.position.set(sunX, sunY, 0);
    group.add(sunCore);

    // 14 Iconic Sculptural Radial Short-Pipe Solar Rays (精炼紧凑比例，严格还原校徽太阳周围的短管道光芒!)
    const pipeRaysGroup = new THREE.Group();
    pipeRaysGroup.position.set(sunX, sunY, 0);
    const rayCount = 14;
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2 + 0.11;
      const rayLen = (i % 2 === 0) ? 0.90 : 0.68;
      const rMid = 1.15 + rayLen * 0.5;
      const tubeRay = new THREE.Mesh(
        new THREE.CylinderGeometry(0.105, 0.125, rayLen, 8),
        i % 2 === 0 ? bronzeMat : bronzeLightMat
      );
      tubeRay.position.set(Math.cos(a) * rMid, Math.sin(a) * rMid, 0);
      tubeRay.rotation.z = a - Math.PI / 2;
      pipeRaysGroup.add(tubeRay);
    }
    group.add(pipeRaysGroup);

    // Subtle luminous golden coronas around the Created Sun
    const coronaA = new THREE.Mesh(new THREE.TorusGeometry(2.18, 0.055, 8, 44), ringMat);
    coronaA.position.set(sunX, sunY, 0);
    coronaA.rotation.x = 0.24;
    group.add(coronaA);

    const coronaB = new THREE.Mesh(new THREE.TorusGeometry(2.54, 0.032, 8, 48), ringMat);
    coronaB.position.set(sunX, sunY, 0);
    coronaB.rotation.y = 0.62;
    coronaB.rotation.x = -0.28;
    group.add(coronaB);

    const halo = makeGlowSprite('#ffd684', 7.4, o.sunGlow);
    halo.position.set(sunX, sunY, 0);
    group.add(halo);

    // Rising Golden Spark Motes ascending around the sculpture (升腾金辉粒子)
    const sparkCount = 24;
    const sparkPos = new Float32Array(sparkCount * 3);
    const sparkPhase = new Float32Array(sparkCount);
    for (let i = 0; i < sparkCount; i++) {
      const a = (i / sparkCount) * Math.PI * 2 * 2.3;
      const r = 1.8 + (i % 5) * 0.62;
      sparkPos[i * 3] = Math.cos(a) * r;
      sparkPos[i * 3 + 1] = 2.4 + (i / sparkCount) * 10.2;
      sparkPos[i * 3 + 2] = Math.sin(a) * r;
      sparkPhase[i] = (i / sparkCount);
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: '#ffeaac',
      size: 0.34,
      transparent: true,
      opacity: 0.76,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sparks = new THREE.Points(sparkGeo, sparkMat);
    group.add(sparks);

    group.scale.setScalar(o.scale);

    return {
      group: group,
      update: function (dt, time) {
        sunUniforms.uTime.value = time;
        coronaA.rotation.z += dt * 0.38;
        coronaB.rotation.z -= dt * 0.26;
        coronaB.rotation.y = 0.62 + Math.sin(time * 0.6) * 0.22;

        const p = 1 + 0.055 * Math.sin(time * 1.8);
        halo.scale.setScalar(7.4 * p);
        halo.material.opacity = o.sunGlow * (0.86 + 0.14 * Math.sin(time * 1.8));

        // Gently drift golden sparks upward & spiral
        const attr = sparkGeo.attributes.position;
        for (let i = 0; i < sparkCount; i++) {
          let y = attr.getY(i) + dt * (0.72 + (i % 3) * 0.22);
          if (y > 13.4) y = 2.4;
          const a = sparkPhase[i] * 14.0 + time * 0.48;
          const r = 1.65 + Math.sin(y * 0.45 + i) * 0.65 + (i % 4) * 0.35;
          attr.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
        }
        attr.needsUpdate = true;
      }
    };
  }

  /**
   * 2. 游梁式抽油机（磕头机）— 精细工业雕塑级石油文化地标（实时抽采动画！）
   */
  function createPumpjack(THREE, makeToon, opts) {
    const o = Object.assign({
      scale: 1.0,
      redColor: '#cf423c',
      navyColor: '#283d5e',
      speed: 1.25,
      pedestalHeight: 0
    }, opts || {});

    const root = new THREE.Group();
    const group = new THREE.Group();
    if (o.pedestalHeight > 0) {
      const pedStone = makeToon('#d6cec2', { emissive: '#3e3634', emissiveIntensity: 0.16 });
      const pedDark = makeToon('#686472', { emissive: '#262434', emissiveIntensity: 0.18 });
      const pedTrim = makeToon('#e8c26e', { emissive: '#584014', emissiveIntensity: 0.22 });
      const ph = o.pedestalHeight;
      const lower = new THREE.Mesh(new THREE.BoxGeometry(11.4, ph * 0.55, 6.2), pedDark);
      lower.position.y = ph * 0.275;
      const upper = new THREE.Mesh(new THREE.BoxGeometry(10.0, ph * 0.45, 5.0), pedStone);
      upper.position.y = ph * 0.775;
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.18, 5.3), pedTrim);
      cornice.position.y = ph - 0.04;
      root.add(lower, upper, cornice);
      group.position.y = ph;
    }
    root.add(group);
    const padMat = makeToon('#c6c0b6', { emissive: '#34302c', emissiveIntensity: 0.14 });
    const redMat = makeToon(o.redColor, { emissive: '#581a1c', emissiveIntensity: 0.26 });
    const navyMat = makeToon(o.navyColor, { emissive: '#16243d', emissiveIntensity: 0.24 });
    const goldMat = makeToon('#f5c452', { emissive: '#644614', emissiveIntensity: 0.24 });
    const steelMat = makeToon('#dfe6ee', { emissive: '#425060', emissiveIntensity: 0.18 });

    // Concrete foundation pad & golden exhibition curb (混凝土台座 + 展台亮边)
    const pad = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.5, 4.0), padMat);
    pad.position.set(0, 0.25, 0);
    group.add(pad);

    const padTrim = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.12, 4.2), goldMat);
    padTrim.position.set(0, 0.08, 0);
    group.add(padTrim);

    // Subtle warm uplight aura disk on pad
    const glowDisk = new THREE.Mesh(
      new THREE.CircleGeometry(3.8, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: '#ffd890', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    glowDisk.position.set(0, 0.52, 0);
    group.add(glowDisk);

    // Twin Steel Base Skids (双工字钢底座导轨)
    for (let z = -0.88; z <= 0.88; z += 1.76) {
      const skid = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.34, 0.36), navyMat);
      skid.position.set(0, 0.64, z);
      group.add(skid);
    }

    // Industrial Safety Perimeter Guardrail around pad (黄蓝安全护栏)
    const railPosts = [[-4.1, -1.75], [-4.1, 1.75], [4.1, -1.75], [4.1, 1.75], [0, -1.75], [0, 1.75]];
    railPosts.forEach(function (pt) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.95, 6), goldMat);
      post.position.set(pt[0], 0.96, pt[1]);
      group.add(post);
    });
    for (let z = -1.75; z <= 1.75; z += 3.5) {
      const barTop = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.07, 0.07), goldMat);
      barTop.position.set(0, 1.38, z);
      const barMid = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.05, 0.05), navyMat);
      barMid.position.set(0, 0.98, z);
      group.add(barTop, barMid);
    }

    // Iconic A-frame Samson Post + Diagonal Lattice Bracing + Service Ladder (A型钢架 + 交叉腹杆 + 检修爬梯)
    const postTopY = 5.55;
    function addStrut(aArr, bArr, rad, mat) {
      const a = new THREE.Vector3(aArr[0], aArr[1], aArr[2]);
      const b = new THREE.Vector3(bArr[0], bArr[1], bArr[2]);
      const dir = b.clone().sub(a);
      const len = dir.length();
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.88, rad, len, 6), mat);
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      group.add(m);
    }
    const legSpecs = [
      [[-1.35, 0.72, -0.88], [0, postTopY, -0.35]],
      [[ 1.35, 0.72, -0.88], [0, postTopY, -0.35]],
      [[-1.35, 0.72,  0.88], [0, postTopY,  0.35]],
      [[ 1.35, 0.72,  0.88], [0, postTopY,  0.35]]
    ];
    legSpecs.forEach(function (pair) { addStrut(pair[0], pair[1], 0.17, navyMat); });

    // Horizontal & diagonal X-braces on both sides of Samson Post
    for (let s = -1; s <= 1; s += 2) {
      const zLow = s * 0.78, zMid = s * 0.56;
      addStrut([-1.05, 1.85, zLow], [0.65, 3.65, zMid], 0.075, goldMat);
      addStrut([1.05, 1.85, zLow], [-0.65, 3.65, zMid], 0.075, goldMat);
    }
    const crossA = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.18, 1.42), navyMat);
    crossA.position.set(0, 3.05, 0);
    group.add(crossA);

    // Service Ladder rungs on front-right face
    for (let r = 0; r < 7; r++) {
      const t = (r + 1) / 8;
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.62), steelMat);
      rung.position.set(1.35 * (1 - t) + 0.15, 0.72 + t * (postTopY - 0.9), 0.72 * (1 - t) + 0.32 * t);
      group.add(rung);
    }

    // Saddle pivot hub (顶部黄金轴承座)
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.24, 12).rotateX(Math.PI / 2), goldMat);
    hub.position.set(0, postTopY, 0);
    group.add(hub);

    // Wellhead Christmas Tree at front with flanged valve & spoked handwheel (前部采油树井口装置 + 手轮阀门)
    const wellX = -3.72;
    const wellBase = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.5, 1.4, 10), redMat);
    wellBase.position.set(wellX, 1.15, 0);
    const wellFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.14, 10), steelMat);
    wellFlange.position.set(wellX, 1.62, 0);
    const wellValve = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.24, 0.28), goldMat);
    wellValve.position.set(wellX, 1.42, 0);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 6, 16), goldMat);
    wheel.position.set(wellX + 0.58, 1.42, 0);
    wheel.rotation.y = Math.PI / 2;
    group.add(wellBase, wellFlange, wellValve, wheel);

    // Gearbox & Electric Motor housing with cooling fins at rear (后部减速箱与散热翅片电机)
    const gearX = 2.7;
    const gearBox = new THREE.Mesh(new THREE.BoxGeometry(1.82, 1.92, 1.56), navyMat);
    gearBox.position.set(gearX, 1.62, 0);
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.05, 10).rotateZ(Math.PI / 2), redMat);
    motor.position.set(gearX - 1.35, 1.18, 0);
    group.add(gearBox, motor);

    // --- Animated Walking Beam + Horsehead (工字钢石油红游梁 + 金边弧形驴头) ---
    const beamPivot = new THREE.Group();
    beamPivot.position.set(0, postTopY, 0);
    group.add(beamPivot);

    // I-beam web + top/bottom gold accent flanges
    const beamWeb = new THREE.Mesh(new THREE.BoxGeometry(6.55, 0.44, 0.42), redMat);
    beamWeb.position.set(-0.22, 0.18, 0);
    const beamFlangeTop = new THREE.Mesh(new THREE.BoxGeometry(6.62, 0.09, 0.56), goldMat);
    beamFlangeTop.position.set(-0.22, 0.42, 0);
    const beamFlangeBot = new THREE.Mesh(new THREE.BoxGeometry(6.62, 0.08, 0.54), navyMat);
    beamFlangeBot.position.set(-0.22, -0.05, 0);
    beamPivot.add(beamWeb, beamFlangeTop, beamFlangeBot);

    // Curved Horsehead with dual plates & gleaming golden arc rim (经典弧形驴头)
    const headShape = new THREE.Shape();
    headShape.moveTo(0, 1.12);
    headShape.quadraticCurveTo(-1.02, 0.36, -0.86, -1.32);
    headShape.lineTo(-0.34, -1.24);
    headShape.quadraticCurveTo(-0.36, 0.16, 0.3, 0.9);
    headShape.closePath();
    const headFace = new THREE.Mesh(new THREE.ShapeGeometry(headShape), redMat);
    headFace.position.set(-3.28, 0.12, 0.3);
    const headFace2 = headFace.clone();
    headFace2.position.z = -0.3;
    const headEdge = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.34, 0.62), goldMat);
    headEdge.position.set(-3.72, -0.06, 0);
    headEdge.rotation.z = -0.14;
    beamPivot.add(headFace, headFace2, headEdge);

    // Twin Bridle Cables + Carrier Bar + Polished Rod pumping vertically (双钢丝绳悬绳器与抽油光杆)
    const rodGroup = new THREE.Group();
    rodGroup.position.set(wellX, 3.4, 0);
    const cableL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.5, 6), steelMat);
    cableL.position.set(0, 1.2, 0.16);
    const cableR = cableL.clone();
    cableR.position.z = -0.16;
    const carrier = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.44), goldMat);
    carrier.position.set(0, 0.05, 0);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 2.6, 8), steelMat);
    rod.position.set(0, -1.2, 0);
    rodGroup.add(cableL, cableR, carrier, rod);
    group.add(rodGroup);

    // --- Animated Crank & Counterweights (旋转曲柄与黄红配重块) ---
    const crankPivot = new THREE.Group();
    crankPivot.position.set(gearX, 2.02, 0);
    group.add(crankPivot);

    for (let side = -1; side <= 1; side += 2) {
      const crankArm = new THREE.Mesh(new THREE.BoxGeometry(0.44, 2.18, 0.18), navyMat);
      crankArm.position.set(0, 0.68, side * 0.94);
      const weight = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.78, 0.32), goldMat);
      weight.position.set(0, 1.54, side * 0.98);
      const weightStripe = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.16, 0.34), redMat);
      weightStripe.position.set(0, 1.54, side * 0.98);
      crankPivot.add(crankArm, weight, weightStripe);
    }

    // Twin Connecting Pitman Rods (双连杆)
    const pitmanL = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 3.6, 6), steelMat);
    const pitmanR = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 3.6, 6), steelMat);
    group.add(pitmanL, pitmanR);

    root.scale.setScalar(o.scale);

    const pTail = new THREE.Vector3();
    const pCrank = new THREE.Vector3();
    const upY = new THREE.Vector3(0, 1, 0);

    return {
      group: root,
      update: function (dt, time) {
        const phase = time * o.speed;
        crankPivot.rotation.z = -phase;
        const nod = Math.sin(phase) * 0.22;
        beamPivot.rotation.z = nod;
        rodGroup.position.y = 3.42 + Math.sin(phase) * 0.68;

        pTail.set(2.7, postTopY + Math.sin(nod) * 2.7, 0);
        pCrank.set(gearX + Math.sin(phase) * 1.12, 2.02 + Math.cos(phase) * 1.12, 0);
        const dir = pTail.clone().sub(pCrank);
        const mid = pTail.clone().add(pCrank).multiplyScalar(0.5);
        const scaleY = dir.length() / 3.6;
        const q = new THREE.Quaternion().setFromUnitVectors(upY, dir.normalize());

        pitmanL.position.set(mid.x, mid.y, 0.68);
        pitmanL.scale.set(1, scaleY, 1);
        pitmanL.quaternion.copy(q);

        pitmanR.position.set(mid.x, mid.y, -0.68);
        pitmanR.scale.set(1, scaleY, 1);
        pitmanR.quaternion.copy(q);
      }
    };
  }

  /**
   * 3. 石大讲堂群（红砖暖石纹理 + 古典柱础柱头列柱 + 拱形暖光大厅窗）
   */
  function createLectureHallComplex(THREE, makeToon, opts) {
    const o = Object.assign({
      scale: 1.0,
      wallColor: '#eee0ce',
      brickColor: '#bd574c',
      roofColor: '#7e4448',
      glassColor: '#698bb0'
    }, opts || {});

    const group = new THREE.Group();
    const brickTex = createBrickMasonryTexture(THREE, o.brickColor);
    const foyerTex = createArchedFoyerTexture(THREE, o.glassColor);

    const wallMat = makeToon(o.wallColor, { emissive: '#3e3232', emissiveIntensity: 0.16 });
    const brickMat = makeToon('#ffffff', { map: brickTex, emissive: '#421e22', emissiveIntensity: 0.18 });
    const roofMat = makeToon(o.roofColor, { emissive: '#2c1e28', emissiveIntensity: 0.16 });
    const goldAccentMat = new THREE.MeshBasicMaterial({ color: '#ffd994' });
    const warmWinMat = new THREE.MeshBasicMaterial({ color: '#ffe09c' });

    // Grand stepped ceremonial stone plaza & auditorium steps
    for (let i = 0; i < 4; i++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(28.6 - i * 1.2, 0.36, 16.4 - i * 0.9), wallMat);
      st.position.set(0, i * 0.36 + 0.18, 1.3 - i * 0.45);
      group.add(st);
    }

    // Main Auditorium Hall with procedural Qingdao red-brick masonry texture
    const core = new THREE.Mesh(new THREE.BoxGeometry(19.4, 9.6, 11.2), brickMat);
    core.position.set(0, 6.2, -1.0);
    group.add(core);

    // Upper stepped travertine cornice & skylight crown
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.72, 12.0), wallMat);
    cornice.position.set(0, 11.15, -1.0);
    group.add(cornice);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 8.2, 2.3, 18, 1, false, 0, Math.PI), roofMat);
    crown.rotation.y = Math.PI;
    crown.scale.set(1.26, 1, 0.74);
    crown.position.set(0, 12.15, -1.0);
    group.add(crown);

    // Golden frieze bar & classical colonnade portico across the front (8 根精雕柱础柱头礼仪柱廊)
    const entablature = new THREE.Mesh(new THREE.BoxGeometry(21.4, 1.2, 3.3), wallMat);
    entablature.position.set(0, 10.65, 4.95);
    group.add(entablature);

    const frieze = new THREE.Mesh(new THREE.BoxGeometry(20.2, 0.18, 0.16), goldAccentMat);
    frieze.position.set(0, 10.65, 6.64);
    group.add(frieze);

    for (let i = 0; i < 8; i++) {
      const cx = -9.1 + i * 2.6;
      const baseBlock = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.45, 0.92), wallMat);
      baseBlock.position.set(cx, 1.65, 5.65);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 8.15, 12), wallMat);
      col.position.set(cx, 5.85, 5.65);
      const capital = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.38, 0.98), wallMat);
      capital.position.set(cx, 10.02, 5.65);
      group.add(baseBlock, col, capital);
    }

    // Tall Arched Illuminated Auditorium Foyer Facade (拱形大厅暖光玻璃窗)
    const foyer = new THREE.Mesh(
      new THREE.PlaneGeometry(17.2, 7.6),
      new THREE.MeshBasicMaterial({ map: foyerTex })
    );
    foyer.position.set(0, 5.75, 4.65);
    group.add(foyer);

    // Symmetrical Curved Side Wings with warm illuminated ribbon windows (东西环廊副楼)
    for (let side = -1; side <= 1; side += 2) {
      const wingGroup = new THREE.Group();
      wingGroup.position.set(side * 14.8, 0, 0.9);
      wingGroup.rotation.y = -side * 0.24;

      const wing = new THREE.Mesh(new THREE.BoxGeometry(11.6, 7.4, 8.4), wallMat);
      wing.position.y = 4.4;
      const wingRoof = new THREE.Mesh(new THREE.BoxGeometry(12.3, 0.78, 9.0), brickMat);
      wingRoof.position.y = 8.42;
      wingGroup.add(wing, wingRoof);

      // Two floors of warm classroom ribbon windows
      for (let fl = 0; fl < 2; fl++) {
        const wStrip = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 1.35), warmWinMat);
        wStrip.position.set(0, 3.0 + fl * 2.8, 4.24);
        wingGroup.add(wStrip);
      }
      group.add(wingGroup);
    }

    group.scale.setScalar(o.scale);
    return { group: group };
  }

  /**
   * 4. 石大依山面海退台图书馆（程序化幕墙书架阅览灯 + 檐下暖金灯带 + 肋拱玻璃中庭）
   */
  function createTerracedLibrary(THREE, makeToon, opts) {
    const o = Object.assign({
      scale: 1.0,
      stoneColor: '#f2e8da',
      trimColor: '#c4584e',
      glassColor: '#84b4d2'
    }, opts || {});

    const group = new THREE.Group();
    const stoneMat = makeToon(o.stoneColor, { emissive: '#42383e', emissiveIntensity: 0.16 });
    const trimMat = makeToon(o.trimColor, { emissive: '#4a2024', emissiveIntensity: 0.2 });
    const warmCurtainMat = new THREE.MeshBasicMaterial({ map: createLibraryGlassTexture(THREE, true) });
    const coolCurtainMat = new THREE.MeshBasicMaterial({ map: createLibraryGlassTexture(THREE, false) });
    const ledStripMat = new THREE.MeshBasicMaterial({ color: '#ffe6a8' });
    const skylightMat = new THREE.MeshBasicMaterial({
      color: '#a8d8f0', transparent: true, opacity: 0.62, side: THREE.DoubleSide
    });
    const greenMat = makeToon('#589c6a', { emissive: '#1e3c28', emissiveIntensity: 0.16 });

    // 4 cascading architectural terraces stepping upward toward Xiao-Zhushan mountain
    const tiers = [
      { w: 35, h: 3.5, d: 18.4, y: 1.75, z: 2.0 },
      { w: 28.8, h: 3.65, d: 14.2, y: 5.3, z: -0.4 },
      { w: 22.6, h: 3.65, d: 11.2, y: 8.95, z: -2.4 },
      { w: 15.6, h: 3.1, d: 8.6, y: 12.3, z: -3.8 }
    ];

    tiers.forEach(function (t, idx) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), stoneMat);
      body.position.set(0, t.y, t.z);
      group.add(body);

      // Terraced eave slab in Qingdao terracotta accent + glowing warm LED cove strip underneath
      const eave = new THREE.Mesh(new THREE.BoxGeometry(t.w + 1.2, 0.44, t.d + 1.2), trimMat);
      eave.position.set(0, t.y + t.h * 0.5 + 0.18, t.z);
      group.add(eave);

      const led = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.5, 0.11, 0.14), ledStripMat);
      led.position.set(0, t.y + t.h * 0.5 - 0.04, t.z + t.d * 0.5 + 0.34);
      group.add(led);

      // Panoramic textured glass curtain wall facing Tangdao Bay
      const win = new THREE.Mesh(
        new THREE.PlaneGeometry(t.w - 2.2, t.h * 0.68),
        idx % 2 === 0 ? warmCurtainMat : coolCurtainMat
      );
      win.position.set(0, t.y, t.z + t.d * 0.5 + 0.06);
      group.add(win);

      // Side glass accents
      for (let side = -1; side <= 1; side += 2) {
        const sWin = new THREE.Mesh(
          new THREE.PlaneGeometry(t.d - 2.4, t.h * 0.62),
          idx % 2 === 1 ? warmCurtainMat : coolCurtainMat
        );
        sWin.position.set(side * (t.w * 0.5 + 0.06), t.y, t.z);
        sWin.rotation.y = side * (Math.PI / 2);
        group.add(sWin);
      }

      // Lush sculpted rooftop terrace gardens
      if (idx < 3) {
        const hedge = new THREE.Mesh(new THREE.BoxGeometry(t.w - 3.2, 0.52, 1.15), greenMat);
        hedge.position.set(0, t.y + t.h * 0.5 + 0.62, t.z + t.d * 0.5 - 1.05);
        group.add(hedge);

        // Sculpted rounded bushes along terrace edge
        const nBush = 5 - idx;
        for (let b = 0; b < nBush; b++) {
          const bx = -t.w * 0.36 + (b / Math.max(1, nBush - 1)) * (t.w * 0.72);
          const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 0), greenMat);
          puff.position.set(bx, t.y + t.h * 0.5 + 0.92, t.z + t.d * 0.5 - 1.0);
          group.add(puff);
        }
      }
    });

    // Iconic Ribbed Translucent Glass Atrium Vault spanning the top terrace (肋拱玻璃阳光中庭)
    const vault = new THREE.Mesh(
      new THREE.CylinderGeometry(6.75, 6.75, 6.4, 24, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2),
      skylightMat
    );
    vault.position.set(0, 13.0, -3.6);
    group.add(vault);

    for (let r = -2; r <= 2; r++) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(6.85, 0.24, 8, 28, Math.PI), trimMat);
      arch.position.set(0, 13.0, -3.6 + r * 1.55);
      group.add(arch);
    }

    group.scale.setScalar(o.scale);
    return { group: group };
  }

  /**
   * 5. 「惟真惟实」花岗岩校训石（双层花坛绿篱台基 + 篆刻红印高清书法碑面）
   */
  function createMottoStone(THREE, makeToon, opts) {
    const o = Object.assign({ scale: 1.0 }, opts || {});
    const group = new THREE.Group();

    const base1 = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.38, 2.4), makeToon('#aba49a'));
    base1.position.y = 0.19;
    const base2 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.36, 1.85), makeToon('#d4cbc0'));
    base2.position.y = 0.54;
    group.add(base1, base2);

    // Trimmed ornamental greenery flanking the motto stone
    const hedgeMat = makeToon('#4c8d5e');
    const bloomMat = makeToon('#f6b4b8');
    for (let side = -1; side <= 1; side += 2) {
      const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 0), hedgeMat);
      shrub.scale.set(1.1, 0.72, 1.1);
      shrub.position.set(side * 2.25, 0.62, 0.18);
      group.add(shrub);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), bloomMat);
      fl.position.set(side * 2.2, 0.98, 0.34);
      group.add(fl);
    }

    // High-resolution calligraphy + crimson seal granite canvas texture
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 512, 256);
    gr.addColorStop(0, '#d8cec0');
    gr.addColorStop(0.5, '#c6baa9');
    gr.addColorStop(1, '#aea291');
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 2000; i++) {
      g.fillStyle = i % 2 ? 'rgba(62,54,48,.11)' : 'rgba(255,250,242,.15)';
      g.fillRect((i * 73) % 512, (i * 137) % 256, 2, 2);
    }
    // Engraved subtle border line
    g.strokeStyle = 'rgba(138, 92, 68, 0.35)';
    g.lineWidth = 3;
    g.strokeRect(18, 18, 476, 220);

    // Calligraphy with embossed highlight & shadow
    g.font = 'bold 80px "Kaiti SC","STKaiti","KaiTi","Songti SC",serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,248,236,0.5)';
    g.fillText('惟 真 惟 实', 246, 114);
    g.fillStyle = '#a4282c';
    g.fillText('惟 真 惟 实', 244, 112);

    // Traditional crimson stone seal stamp on right
    g.fillStyle = '#b43032';
    g.fillRect(424, 92, 34, 44);
    g.fillStyle = '#f8eadc';
    g.font = 'bold 16px "Songti SC","SimSun",serif';
    g.fillText('石', 441, 105);
    g.fillText('大', 441, 124);

    g.fillStyle = '#5c3c2c';
    g.font = '600 24px "Songti SC","SimSun",serif';
    g.fillText('中国石油大学（华东）校训', 256, 198);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const stoneMat = makeToon('#ffffff', { map: tex });
    const stone = new THREE.Mesh(new THREE.BoxGeometry(3.85, 2.0, 0.96), stoneMat);
    stone.position.y = 1.68;
    group.add(stone);

    // Sculpted cap ridge on top of monolith
    const cap = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.24, 0.84), makeToon('#c6baaa'));
    cap.position.y = 2.76;
    group.add(cap);

    group.scale.setScalar(o.scale);
    return { group: group };
  }

  /**
   * 6. 「中国石油大学（华东）」南门描金回纹校名牌匾高清纹理（含官方蓝金《创造太阳》圆形校徽）
   *    画布比例 2048×200 (10.24:1) 精确匹配 11.8m×1.14m (10.35:1) 门匾，保证圆形校徽与书法字体零拉伸变形！
   */
  function drawUPCCrest(g, cx, cy, R) {
    g.save();
    g.translate(cx, cy);

    // Subtle drop shadow behind circular medallion
    g.shadowColor = 'rgba(18,6,8,0.62)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 3;

    // 1. Metallic gold outer rim + official UPC Petroleum Deep Blue (#0c3b7a) enamel disc
    const discGrad = g.createRadialGradient(-R * 0.25, -R * 0.3, R * 0.1, 0, 0, R);
    discGrad.addColorStop(0, '#1854a4');
    discGrad.addColorStop(0.55, '#0d3c7c');
    discGrad.addColorStop(1, '#07244e');
    g.beginPath();
    g.arc(0, 0, R, 0, Math.PI * 2);
    g.fillStyle = discGrad;
    g.fill();

    g.shadowBlur = 0;
    g.shadowOffsetY = 0;

    // Outer gleaming gold ring + inner hairline concentric ring
    g.strokeStyle = '#ffe59c';
    g.lineWidth = Math.max(2.5, R * 0.055);
    g.beginPath();
    g.arc(0, 0, R * 0.96, 0, Math.PI * 2);
    g.stroke();

    g.strokeStyle = 'rgba(255,244,214,0.88)';
    g.lineWidth = Math.max(1.4, R * 0.024);
    g.beginPath();
    g.arc(0, 0, R * 0.66, 0, Math.PI * 2);
    g.stroke();

    // 2. Arched ring text: "CHINA UNIVERSITY OF PETROLEUM" on top & "1953" at bottom
    const textR = R * 0.805;
    const topStr = 'CHINA UNIVERSITY OF PETROLEUM';
    g.fillStyle = '#fff6dc';
    g.font = 'bold ' + Math.round(R * 0.165) + 'px Georgia,"Times New Roman",sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const startAng = -Math.PI * 0.84;
    const endAng = -Math.PI * 0.16;
    for (let i = 0; i < topStr.length; i++) {
      const a = startAng + (endAng - startAng) * (i / (topStr.length - 1));
      g.save();
      g.rotate(a + Math.PI / 2);
      g.fillText(topStr[i], 0, -textR);
      g.restore();
    }

    // Flanking tiny gold stars on left & right of lower arc
    for (let s = -1; s <= 1; s += 2) {
      const sa = Math.PI * 0.5 + s * 0.66;
      g.fillStyle = '#ffe394';
      g.beginPath();
      g.arc(Math.cos(sa) * textR, Math.sin(sa) * textR, R * 0.036, 0, Math.PI * 2);
      g.fill();
    }

    // Founding year "1953" centered in lower arc
    g.fillStyle = '#ffe8a8';
    g.font = 'bold ' + Math.round(R * 0.21) + 'px Georgia,"Times New Roman",serif';
    g.fillText('1953', 0, R * 0.815);

    // 3. Center iconic "Creating the Sun" (《创造太阳》) UPC emblem: Sun + Solar Rays + Crossed Oil Pipelines / Uplifted Arms + Open Book
    const ir = R * 0.58;

    // Radiant golden-white sun orb
    const sunGrad = g.createRadialGradient(0, -ir * 0.30, ir * 0.04, 0, -ir * 0.26, ir * 0.28);
    sunGrad.addColorStop(0, '#ffffff');
    sunGrad.addColorStop(0.55, '#ffe89c');
    sunGrad.addColorStop(1, '#f2b84c');
    g.fillStyle = sunGrad;
    g.beginPath();
    g.arc(0, -ir * 0.26, ir * 0.24, 0, Math.PI * 2);
    g.fill();

    // Short radiating solar/pipeline rays above sun
    g.strokeStyle = '#fff5d4';
    g.lineWidth = Math.max(1.5, R * 0.030);
    g.lineCap = 'round';
    const rayAngles = [-Math.PI * 0.82, -Math.PI * 0.66, -Math.PI * 0.50, -Math.PI * 0.34, -Math.PI * 0.18];
    for (let i = 0; i < rayAngles.length; i++) {
      const a = rayAngles[i];
      g.beginPath();
      g.moveTo(Math.cos(a) * ir * 0.34, -ir * 0.26 + Math.sin(a) * ir * 0.34);
      g.lineTo(Math.cos(a) * ir * 0.54, -ir * 0.26 + Math.sin(a) * ir * 0.54);
      g.stroke();
    }

    // Twin sweeping crossed pipeline / uplifted arms cradling the sun
    g.strokeStyle = '#ffffff';
    g.lineWidth = Math.max(2.2, R * 0.068);
    for (let side = -1; side <= 1; side += 2) {
      g.beginPath();
      g.moveTo(side * -ir * 0.44, ir * 0.56);
      g.quadraticCurveTo(side * ir * 0.04, ir * 0.14, side * ir * 0.56, -ir * 0.22);
      g.stroke();
    }

    // Open book ("书本") silhouette at base of emblem
    g.strokeStyle = '#ffe59c';
    g.lineWidth = Math.max(1.8, R * 0.045);
    g.beginPath();
    g.moveTo(-ir * 0.56, ir * 0.48);
    g.quadraticCurveTo(-ir * 0.26, ir * 0.36, 0, ir * 0.58);
    g.quadraticCurveTo(ir * 0.26, ir * 0.36, ir * 0.56, ir * 0.48);
    g.stroke();

    // Subtle glass enamel sheen across upper half
    const sheen = g.createLinearGradient(0, -R, 0, 0);
    sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sheen;
    g.beginPath();
    g.arc(0, 0, R * 0.93, Math.PI * 1.05, Math.PI * 1.95);
    g.closePath();
    g.fill();

    g.restore();
  }

  function createUPCGatePlaqueTexture(THREE) {
    const W = 2048, H = 200;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');

    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#5a262c');
    bg.addColorStop(0.45, '#763339');
    bg.addColorStop(1, '#461d22');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    for (let i = 0; i < 3600; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,235,205,.04)' : 'rgba(20,10,14,.08)';
      g.fillRect((i * 313) % W, (i * 89) % H, 2, 2);
    }

    // Ceremonial double gold frame + corner brackets
    g.strokeStyle = '#f8d688';
    g.lineWidth = 5;
    g.strokeRect(18, 11, W - 36, H - 22);
    g.strokeStyle = 'rgba(248,214,136,.52)';
    g.lineWidth = 2;
    g.strokeRect(28, 20, W - 56, H - 40);

    // Corner gold diamond filigree accents
    const corners = [[44, 34], [W - 44, 34], [44, H - 34], [W - 44, H - 34]];
    g.fillStyle = '#ffe5a4';
    corners.forEach(function (pt) {
      g.beginPath();
      g.moveTo(pt[0], pt[1] - 6);
      g.lineTo(pt[0] + 6, pt[1]);
      g.lineTo(pt[0], pt[1] + 6);
      g.lineTo(pt[0] - 6, pt[1]);
      g.closePath();
      g.fill();
    });

    // Official Circular UPC Crest (校徽) cleanly balanced on the left of the calligraphy lockup
    const crestX = 438, crestY = H * 0.5, crestR = 74;
    drawUPCCrest(g, crestX, crestY, crestR);

    // Subtle vertical gold divider bar between crest and university title
    const divG = g.createLinearGradient(0, 34, 0, H - 34);
    divG.addColorStop(0, 'rgba(255,229,164,0)');
    divG.addColorStop(0.5, 'rgba(255,229,164,0.72)');
    divG.addColorStop(1, 'rgba(255,229,164,0)');
    g.strokeStyle = divG;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(544, 34);
    g.lineTo(544, H - 34);
    g.stroke();

    // Metallic Gold Gradient Calligraphy University Name (balanced optically with crest)
    const textCenterX = 1134;
    const goldGrad = g.createLinearGradient(0, 34, 0, 126);
    goldGrad.addColorStop(0, '#fff7d4');
    goldGrad.addColorStop(0.5, '#ffe08e');
    goldGrad.addColorStop(1, '#dfa44c');
    g.shadowColor = 'rgba(28,8,10,.65)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 4;
    g.fillStyle = goldGrad;
    g.font = 'bold 92px "Kaiti SC","STKaiti","KaiTi","Songti SC",serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('中国石油大学（华东）', textCenterX, 82);

    g.shadowBlur = 0;
    g.shadowOffsetY = 0;
    g.fillStyle = 'rgba(255,238,198,.92)';
    g.font = '600 29px Georgia,"Times New Roman",serif';
    g.fillText('CHINA UNIVERSITY OF PETROLEUM (EAST CHINA)', textCenterX, 152);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;

    // Overlay pixel-authentic official UPC emblem bitmap (embedded offline WebP) once decoded (~1ms)
    if (typeof window !== 'undefined' && window.TIDE_NANO_ART && window.TIDE_NANO_ART.upcEmblem) {
      const emblemImg = new Image();
      emblemImg.onload = function () {
        g.save();
        g.shadowColor = 'rgba(18,6,8,0.58)';
        g.shadowBlur = 10;
        g.shadowOffsetY = 3;
        // Clean porcelain-white circular backing under emblem
        g.beginPath();
        g.arc(crestX, crestY, crestR, 0, Math.PI * 2);
        g.fillStyle = '#f8f9fc';
        g.fill();
        g.shadowBlur = 0;
        g.shadowOffsetY = 0;

        // Clip & paint exact official UPC emblem image
        g.save();
        g.beginPath();
        g.arc(crestX, crestY, crestR * 0.945, 0, Math.PI * 2);
        g.clip();
        g.drawImage(emblemImg, crestX - crestR * 0.955, crestY - crestR * 0.955, crestR * 1.91, crestR * 1.91);
        g.restore();

        // Crisp metallic gold outer bezel rim matching plaque filigree
        g.strokeStyle = '#ffe59c';
        g.lineWidth = 4.5;
        g.beginPath();
        g.arc(crestX, crestY, crestR * 0.965, 0, Math.PI * 2);
        g.stroke();
        g.restore();

        tex.needsUpdate = true;
      };
      emblemImg.src = window.TIDE_NANO_ART.upcEmblem;
    }

    return tex;
  }

  global.UPCLandmarks = {
    createCreatingSunSculpture: createCreatingSunSculpture,
    createPumpjack: createPumpjack,
    createLectureHallComplex: createLectureHallComplex,
    createTerracedLibrary: createTerracedLibrary,
    createMottoStone: createMottoStone,
    createUPCGatePlaqueTexture: createUPCGatePlaqueTexture
  };
})(window);
