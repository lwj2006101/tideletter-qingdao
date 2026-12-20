/**
 * 潮汐来信 · TideLetter
 * 青岛山海火漆信封封面模块 (src/ui/sea-cover.js)
 * 包含：
 *  - 海雾青与暖杏夕阳交织的背景光影 + 2D 浮尘与海风花瓣粒子
 *  - 纸纹信封 + 海盐波纹内衬 + 海蓝绣球小枝 + 琴岛海滨灯塔邮票 + 青岛邮戳
 *  - 浪花与纸飞机浮雕火漆印章（轻触裂开 → 抽信 → 展开双折信纸）
 *  - 一键入口：「启程」「山海地图」「校园档案」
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

  const SERIF = '"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC","SimSun",serif';
  const KAITI = '"Kaiti SC","STKaiti","KaiTi","BiauKai","Noto Serif CJK SC",serif';

  const COVER_CSS = [
    '#cover{position:fixed;inset:0;z-index:9;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;',
    '--W:min(86vw,600px,66vh);--H:calc(var(--W) / 1.5);--LW:calc(var(--W) * .9);--LH:calc(var(--LW) * 1.38);',
    '--ink:#24324c;color:var(--ink);font-family:' + SERIF + ';transition:opacity 1.3s ease;',
    'background:radial-gradient(circle at 14% 8%,rgba(148,208,236,.92),rgba(148,208,236,0) 48%),',
    'radial-gradient(ellipse at 82% 16%,#fffcf2 0%,rgba(255,250,238,0) 56%),',
    'radial-gradient(ellipse at 50% 98%,rgba(94,166,204,.46),rgba(94,166,204,0) 52%),',
    'linear-gradient(170deg,#cfe4ee 0%,#f5ecda 36%,#edd4ba 70%,#c9d5df 100%)}',
    '#cover.gone{opacity:0}',
    '#cover::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:1;',
    'background:radial-gradient(ellipse at 50% 46%,rgba(0,0,0,0) 52%,rgba(44,68,92,.22) 100%)}',
    '#cover .cv-artbg{position:absolute;inset:-3%;z-index:0;background-size:cover;background-position:center 46%;pointer-events:none;',
    'animation:cvKenBurns 26s ease-in-out infinite alternate;filter:saturate(1.06) brightness(1.02)}',
    '@keyframes cvKenBurns{from{transform:scale(1.0) translate3d(0,0,0)}to{transform:scale(1.06) translate3d(-1.2%, -0.8%, 0)}}',
    '#cover .cv-artveil{position:absolute;inset:0;z-index:0;pointer-events:none;',
    'background:radial-gradient(ellipse at 50% 48%,rgba(255,250,242,.26) 0%,rgba(16,32,56,.24) 55%,rgba(10,20,38,.52) 100%),',
    'linear-gradient(180deg,rgba(12,26,48,.50) 0%,rgba(255,248,236,.12) 34%,rgba(16,30,54,.24) 76%,rgba(10,20,38,.58) 100%)}',
    '#cover .cv-window{position:absolute;right:-8vmax;top:-10vmax;width:64vmax;height:54vmax;display:grid;grid-template-columns:1fr 1fr;',
    'grid-template-rows:1fr 1fr;gap:2.4vmax;filter:blur(16px);mix-blend-mode:screen;opacity:.62;pointer-events:none;',
    'transform:skewX(-14deg) rotate(5deg);animation:cvWin 17s ease-in-out infinite alternate}',
    '#cover .cv-window i{border-radius:8px;background:linear-gradient(160deg,rgba(255,252,240,.98),rgba(232,246,252,.55))}',
    '@keyframes cvWin{from{opacity:.5;translate:0 0}to{opacity:.74;translate:-2.6vmax .8vmax}}',
    '#cover .cv-leaves{position:absolute;left:-7vmax;top:-9vmax;width:52vmax;pointer-events:none;opacity:.18;filter:blur(7px);mix-blend-mode:multiply;',
    'transform-origin:12% 8%;animation:cvSway 9s ease-in-out infinite alternate}',
    '#cover .cv-leaves.r{left:auto;top:auto;right:-10vmax;bottom:-12vmax;width:44vmax;opacity:.12;transform:rotate(180deg);transform-origin:88% 92%;animation-duration:11s}',
    '@keyframes cvSway{from{rotate:-1.6deg}to{rotate:1.8deg}}',
    '#cover .cv-beams{position:absolute;inset:-25%;pointer-events:none;filter:blur(24px);mix-blend-mode:screen;',
    'background:repeating-linear-gradient(116deg,rgba(255,248,228,0) 0 9%,rgba(255,248,228,.38) 11.5% 14%,rgba(255,248,228,0) 17% 27%);',
    'animation:cvBeam 21s ease-in-out infinite alternate}',
    '@keyframes cvBeam{from{translate:-3% 0;opacity:.5}to{translate:3% 0;opacity:.92}}',
    '#cover canvas.cv-atmo{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2}',
    '#cover .cv-grain{position:absolute;inset:0;pointer-events:none;z-index:1;background-image:var(--grain);opacity:.52;mix-blend-mode:multiply}',
    '#cover .cv-horizon{position:absolute;left:0;right:0;bottom:0;width:100%;height:20vh;min-height:110px;display:block;pointer-events:none;z-index:1;opacity:.62}',
    '#cover .cv-horizon .w-a{animation:cvWaveDrift 14s ease-in-out infinite alternate}',
    '#cover .cv-horizon .w-b{animation:cvWaveDrift 19s ease-in-out infinite alternate-reverse}',
    '@keyframes cvWaveDrift{from{transform:translateX(-16px)}to{transform:translateX(16px)}}',
    '#cover .cv-head{position:relative;z-index:3;text-align:center;margin-bottom:clamp(14px,3.2vh,34px);transition:opacity .9s ease,translate .9s ease}',
    '#cover .cv-crest{position:relative;overflow:hidden;display:inline-flex;align-items:center;gap:8px;padding:5px 18px;margin-bottom:10px;border-radius:999px;',
    'background:rgba(14,32,56,.62);border:1px solid rgba(255,226,164,.55);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);',
    'box-shadow:0 6px 22px rgba(8,18,36,.32),inset 0 1px 0 rgba(255,248,224,.28);',
    'font-size:11.5px;letter-spacing:.26em;color:#ffebc0}',
    '#cover .cv-crest::after{content:"";position:absolute;top:0;left:-80%;width:55%;height:100%;',
    'background:linear-gradient(105deg,transparent,rgba(255,244,204,.65),transparent);animation:cvSheen 5.5s ease-in-out infinite}',
    '@keyframes cvSheen{0%,55%{left:-80%}100%{left:140%}}',
    '#cover .cv-kicker{font-size:clamp(11px,1.3vw,13px);letter-spacing:.32em;color:rgba(244,250,255,.92);text-shadow:0 1px 10px rgba(8,18,36,.75)}',
    '#cover h1{margin:.2em 0 .12em;font-weight:500;font-size:clamp(32px,5.4vw,58px);letter-spacing:.44em;text-indent:.44em;color:#fffcf4;',
    'text-shadow:0 2px 16px rgba(8,18,36,.72),0 0 32px rgba(255,232,184,.42)}',
    '#cover .cv-en{font:italic clamp(12px,1.5vw,15px)/1.4 Georgia,"Times New Roman",serif;letter-spacing:.12em;color:#fff9ec;text-shadow:0 2px 12px rgba(6,14,30,.94),0 0 4px rgba(6,14,30,.88)}',
    '#cover .cv-hint{position:relative;z-index:3;margin-top:clamp(16px,3.2vh,32px);display:flex;align-items:center;gap:14px;',
    'font-size:clamp(12px,1.5vw,14px);letter-spacing:.3em;color:#fff8e8;text-shadow:0 1px 10px rgba(8,18,36,.82);animation:cvBreath 3.4s ease-in-out infinite;transition:opacity .8s ease}',
    '#cover .cv-hint::before,#cover .cv-hint::after{content:"";width:38px;height:1px;background:linear-gradient(90deg,rgba(255,236,196,0),rgba(255,224,158,.88))}',
    '#cover .cv-hint::after{transform:scaleX(-1)}',
    '@keyframes cvBreath{0%,100%{opacity:.68}50%{opacity:1}}',
    '#cover .cv-quick{position:relative;z-index:4;margin-top:12px;display:flex;gap:14px;transition:opacity .8s ease}',
    '#cover.p1 .cv-quick{opacity:0;pointer-events:none}',
    '#cover .cv-qbtn{font-family:' + SERIF + ';font-size:12.5px;letter-spacing:.22em;color:#fff8e8;background:rgba(14,32,56,.62);',
    'border:1px solid rgba(255,226,164,.48);border-radius:999px;padding:7px 18px;cursor:pointer;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);',
    'box-shadow:0 8px 22px rgba(6,16,32,.36),inset 0 1px 0 rgba(255,248,224,.24);transition:all .24s}',
    '#cover .cv-qbtn:hover{transform:translateY(-1px);background:rgba(255,224,154,.92);border-color:#ffe6aa;color:#142842;box-shadow:0 10px 26px rgba(6,16,32,.46)}',
    '#cover.p2 .cv-head,#cover.p1 .cv-hint{opacity:0;translate:0 -10px;pointer-events:none;animation:none}',
    '#cover .cv-stage{position:relative;z-index:3;width:var(--W);height:var(--H);flex:none}',
    '#cover .cv-float{position:absolute;inset:0;animation:cvBob 6.8s ease-in-out infinite}',
    '@keyframes cvBob{0%,100%{transform:translateY(0) rotate(-.5deg)}50%{transform:translateY(-6px) rotate(.4deg)}}',
    '#cover.p1 .cv-float{animation:none}',
    '#cover .cv-env{position:absolute;inset:0;perspective:1500px;transform:translateY(var(--dy,0px)) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .35s cubic-bezier(.2,.8,.2,1)}',
    '#cover.p1 .cv-env{transition:transform 1.15s cubic-bezier(.4,0,.2,1)}',
    '#cover .cv-env>*{position:absolute;transition:opacity .8s ease,translate .9s cubic-bezier(.4,0,.2,1)}',
    '#cover .cv-shadow{left:4%;right:4%;bottom:-13%;height:20%;background:radial-gradient(ellipse at center,rgba(48,68,88,.30),rgba(48,68,88,0) 70%);filter:blur(5px)}',
    '#cover .cv-back{inset:0;z-index:0;border-radius:4px;background:var(--grain),linear-gradient(180deg,#e9dcc5,#dac9ae);',
    'box-shadow:0 24px 48px -18px rgba(42,60,82,.45),0 2px 5px rgba(42,60,82,.14);overflow:hidden}',
    '#cover .cv-back::before{content:"";position:absolute;left:0;right:0;top:0;height:64%;',
    'background:radial-gradient(circle,rgba(255,255,255,.45) 0 1.4px,rgba(255,255,255,0) 2px) 0 0/13px 13px,',
    'radial-gradient(circle,rgba(255,255,255,.25) 0 1px,rgba(255,255,255,0) 1.6px) 6.5px 6.5px/13px 13px,linear-gradient(180deg,#b4d4dc,#9ac2ce)}',
    '#cover .cv-letter{z-index:2;left:calc((var(--W) - var(--LW)) / 2);top:calc(var(--H) * .06);width:var(--LW);height:calc(var(--LH) / 2);',
    'transform-style:preserve-3d;transition:transform 1.05s cubic-bezier(.3,.7,.2,1)}',
    '#cover.p3 .cv-letter{transform:translateY(calc(var(--LH) * -.44))}',
    '#cover .cv-panel{position:absolute;left:0;right:0;height:100%;backface-visibility:hidden;-webkit-backface-visibility:hidden;',
    'background:var(--grain),repeating-linear-gradient(180deg,rgba(0,0,0,0) 0 calc(var(--fs) * 2.02 - 1px),rgba(98,146,178,.15) calc(var(--fs) * 2.02 - 1px) calc(var(--fs) * 2.02)),',
    'linear-gradient(180deg,#fefbf4,#f7f1e5);background-position:0 0,0 var(--rule0),0 0;',
    'box-shadow:inset 0 0 28px rgba(120,148,168,.1);padding:calc(var(--LW) * .072) calc(var(--LW) * .092) 0}',
    '#cover .cv-letter{--fs:max(13px,calc(var(--LW) * .040));--rule0:calc(var(--LW) * .072)}',
    '#cover .cv-top{top:0;border-radius:3px 3px 0 0;box-shadow:inset 0 0 28px rgba(120,148,168,.1),0 10px 26px -12px rgba(42,60,82,.32)}',
    '#cover .cv-bot{top:100%;border-radius:0 0 3px 3px;transform-origin:50% 0;transform:rotateX(-179deg);',
    'transition:transform 1.2s cubic-bezier(.45,.05,.2,1);box-shadow:inset 0 0 28px rgba(120,148,168,.1),0 22px 40px -16px rgba(42,60,82,.42)}',
    '#cover .cv-bot::before{content:"";position:absolute;left:0;right:0;top:0;height:7px;background:linear-gradient(rgba(110,136,158,.16),rgba(110,136,158,0))}',
    '#cover.p4 .cv-bot{transform:rotateX(0deg)}',
    '#cover .cv-pocket{inset:0;z-index:3;width:100%;height:100%}',
    '#cover .cv-flap{inset:0;z-index:5;transform-origin:50% 0;transform-style:preserve-3d;transition:transform 1s cubic-bezier(.5,.05,.25,1),opacity .8s ease,translate .9s ease}',
    '#cover .cv-flap>svg{position:absolute;inset:0;width:100%;height:100%;backface-visibility:hidden;-webkit-backface-visibility:hidden}',
    '#cover .cv-flap>svg.in{transform:rotateX(180deg)}',
    '#cover .cv-flap>svg.out{filter:drop-shadow(0 3px 3px rgba(60,74,90,.2))}',
    '#cover.p2 .cv-flap{transform:rotateX(178deg)}',
    '#cover.p2b .cv-flap{z-index:1}',
    '#cover .cv-twine{left:-2.5%;right:-2.5%;top:calc(57% - 2px);height:4px;z-index:6;border-radius:2px;',
    'background:repeating-linear-gradient(62deg,#d6c098 0 3px,#b39870 3px 5px);box-shadow:0 1px 1.5px rgba(60,48,34,.28)}',
    '#cover .cv-sprig{left:5.5%;top:29%;width:31%;z-index:7;transform:rotate(-11deg);filter:drop-shadow(0 2px 2px rgba(42,64,84,.22))}',
    '#cover .cv-addr{left:0;right:26%;top:69%;z-index:4;text-align:center;font-family:' + KAITI + ';color:rgba(36,52,78,.88);',
    'font-size:max(15px,calc(var(--W) * .050));letter-spacing:.18em}',
    '#cover .cv-addr small{display:block;margin-top:.32em;font:italic max(10px,calc(var(--W) * .023))/1.3 Georgia,"Times New Roman",serif;letter-spacing:.09em;color:rgba(72,96,116,.78)}',
    '#cover .cv-post{right:4%;bottom:7%;width:31%;z-index:4;opacity:.92}',
    '#cover .cv-stamp{right:6.5%;bottom:13%;width:12.5%;aspect-ratio:.8;z-index:4;transform:rotate(4deg);padding:5%;',
    'background:#fbf6ea;-webkit-mask:radial-gradient(circle at 50% 50%,transparent 2.1px,#000 2.6px) -4px -4px/8px 8px,linear-gradient(#000,#000) 4px 4px/calc(100% - 8px) calc(100% - 8px) no-repeat;',
    'mask:radial-gradient(circle at 50% 50%,transparent 2.1px,#000 2.6px) -4px -4px/8px 8px,linear-gradient(#000,#000) 4px 4px/calc(100% - 8px) calc(100% - 8px) no-repeat;',
    'box-shadow:0 1px 2px rgba(60,54,44,.25)}',
    '#cover .cv-stamp svg{width:100%;height:100%;display:block}',
    '#cover .cv-seal{left:50%;top:57%;width:calc(var(--W) * .17);aspect-ratio:1;z-index:8;padding:0;border:none;background:none;cursor:pointer;',
    'translate:-50% -50%;filter:drop-shadow(0 4px 6px rgba(56,22,28,.42));outline:none;transition:transform .28s ease}',
    '#cover .cv-seal:hover{transform:scale(1.06)}',
    '#cover .cv-seal svg{width:100%;height:100%;display:block;overflow:visible}',
    '#cover .cv-seal::after{content:"";position:absolute;inset:-14%;border-radius:50%;border:1px solid rgba(170,62,72,.45);animation:cvRing 2.8s ease-out infinite;pointer-events:none}',
    '@keyframes cvRing{from{transform:scale(.82);opacity:.9}to{transform:scale(1.42);opacity:0}}',
    '#cover .cv-seal .half{transform-box:fill-box;transform-origin:center;transition:transform .75s cubic-bezier(.5,0,.75,.3),opacity .55s ease .2s}',
    '#cover.p1 .cv-seal{cursor:default;pointer-events:none}',
    '#cover.p1 .cv-seal::after{display:none}',
    '#cover.p1 .cv-seal .hl{transform:translate(-22%,10%) rotate(-26deg);opacity:0}',
    '#cover.p1 .cv-seal .hr{transform:translate(22%,14%) rotate(22deg);opacity:0}',
    '#cover.p1 .cv-twine{translate:14% 0;opacity:0}',
    '#cover.p1 .cv-sprig{translate:-6% 40%;opacity:0}',
    '#cover.p1 .cv-twine,#cover.p1 .cv-sprig,#cover.p4 .cv-env>*:not(.cv-letter){pointer-events:none}',
    '#cover.p4 .cv-back,#cover.p4 .cv-pocket,#cover.p4 .cv-flap,#cover.p4 .cv-addr,#cover.p4 .cv-post,#cover.p4 .cv-stamp,#cover.p4 .cv-shadow{opacity:0;translate:0 34px}',
    '#cover .cv-date{font-family:' + KAITI + ';font-size:calc(var(--fs) * .78);color:rgba(76,96,112,.76);text-align:right;letter-spacing:.12em;line-height:calc(var(--fs) * 2.02);height:calc(var(--fs) * 2.02)}',
    '#cover .ln{margin:0;font-family:' + KAITI + ';font-size:var(--fs);line-height:2.02;letter-spacing:.07em;color:var(--ink);',
    'opacity:0;filter:blur(3px);translate:0 3px;transition:opacity 1.1s ease,filter 1.2s ease,translate 1.2s ease;transition-delay:calc(var(--d) * .44s)}',
    '#cover .ln.ind{text-indent:2em}',
    '#cover .ln.sign{text-align:right;letter-spacing:.14em}',
    '#cover .ln.ps{font-size:calc(var(--fs) * .76);line-height:1.75;color:rgba(66,84,104,.8);margin-top:.45em}',
    '#cover.p5 .ln{opacity:1;filter:none;translate:0 0}',
    '#cover.fast .ln{transition-duration:.35s;transition-delay:calc(var(--d) * .07s)}',
    '#cover.fast .cv-env>*,#cover.fast .cv-letter,#cover.fast .cv-bot,#cover.fast .cv-flap,#cover.fast .cv-env{transition-duration:.3s}',
    '#cover:not(.p5) .cv-acts{pointer-events:none}',
    '#cover .cv-acts{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.35em .85em;margin-top:calc(var(--fs) * .85)}',
    '#cover #startBtn{font-family:' + SERIF + ';font-size:max(14px,calc(var(--fs) * .94));letter-spacing:.34em;text-indent:.34em;color:#fbf5e8;',
    'background:linear-gradient(180deg,#2d6e96,#1c4d70);border:none;border-radius:999px;padding:.68em 1.85em;cursor:pointer;',
    'box-shadow:0 8px 20px -8px rgba(24,72,108,.65),inset 0 1px 0 rgba(255,255,255,.32);transition:transform .3s ease,box-shadow .3s ease}',
    '#cover #startBtn:hover{transform:translateY(-1px);box-shadow:0 10px 24px -8px rgba(24,72,108,.8)}',
    '#cover .cv-linkbtn{margin:0;padding:.35em .45em;font-family:' + SERIF + ';font-size:max(12px,calc(var(--fs) * .72));letter-spacing:.18em;color:#4f6b80;',
    'background:none;border:none;border-radius:0;text-decoration:underline dotted rgba(79,107,128,.6);text-underline-offset:.35em;cursor:pointer}',
    '#cover .cv-linkbtn:hover{color:#1f4f72}',
    '#cover .recv{margin:.55em 0 0;padding:.48em .78em;border:1px dashed rgba(76,136,166,.45);border-radius:6px;background:rgba(164,212,232,.18);',
    'font-family:' + KAITI + ';font-size:calc(var(--fs) * .78);line-height:1.58;color:#284a62}',
    '#cover .cv-mark{position:absolute;right:7%;bottom:5%;width:16%;opacity:.14;pointer-events:none}',
    '#cover .cv-bloom{position:absolute;inset:0;z-index:20;pointer-events:none;opacity:0;transition:opacity .75s ease;',
    'background:radial-gradient(circle at 50% 48%,#fffaf1 0%,rgba(244,250,255,.92) 40%,rgba(226,242,248,.78) 100%)}',
    '#cover.leaving .cv-bloom{opacity:1}',
    '@media (max-width:520px){#cover .ln{letter-spacing:.04em}#cover .cv-hint{letter-spacing:.22em}#cover .cv-hint::before,#cover .cv-hint::after{width:20px}}',
    '@media (prefers-reduced-motion:reduce){#cover *,#cover *::before,#cover *::after{animation:none!important}}'
  ].join('');

  global.mountSeaCover = function (deps) {
    const startAudio = deps.startAudio;
    const playPaper = deps.playPaper;
    const playArp = deps.playArp;
    const playTone = deps.playTone;
    const openMap = deps.openMap;
    const openGuide = deps.openGuide;

    const startEl = document.getElementById('start');
    const startBtn = document.getElementById('startBtn');
    if (!startEl || !startBtn) return;

    const rng = makeRng(207);
    const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const brand = (global.TIDELETTER_CONFIG && global.TIDELETTER_CONFIG.brand) || {
      title: '潮汐来信',
      kicker: '青岛山海校园　·　一封乘着海风的四年长信',
      english: 'TideLetter · a four-year letter, carried by the sea breeze'
    };

    function makePaperGrain() {
      const c = document.createElement('canvas');
      c.width = c.height = 160;
      const g = c.getContext('2d');
      for (let i = 0; i < 2200; i++) {
        g.fillStyle = 'rgba(' + (108 + Math.floor(rng() * 36)) + ',' + (94 + Math.floor(rng() * 28)) + ',' + (78 + Math.floor(rng() * 24)) + ',' + (0.024 + rng() * 0.045).toFixed(3) + ')';
        g.fillRect(rng() * 160, rng() * 160, rng() < 0.85 ? 1 : 2, 1);
      }
      g.lineWidth = 0.6;
      for (let i = 0; i < 65; i++) {
        const x = rng() * 160, y = rng() * 160, a = rng() * 6.28, len = 4 + rng() * 12;
        g.strokeStyle = 'rgba(130,118,96,' + (0.04 + rng() * 0.045).toFixed(3) + ')';
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + Math.cos(a + 0.6) * len * 0.5, y + Math.sin(a + 0.6) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len);
        g.stroke();
      }
      return 'url(' + c.toDataURL('image/png') + ')';
    }

    function makeWaxSealSvg() {
      const pts = [];
      const p1 = rng() * 6.28, p2 = rng() * 6.28;
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        const r = 44.5 + 2.2 * Math.sin(3 * a + p1) + 1.5 * Math.sin(7 * a + p2) + (rng() - 0.5) * 1.6;
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      const mid = function (u, v) { return [((u[0] + v[0]) / 2).toFixed(2), ((u[1] + v[1]) / 2).toFixed(2)]; };
      let d = 'M' + mid(pts[39], pts[0]).join(' ');
      for (let i = 0; i < 40; i++) d += ' Q' + pts[i][0].toFixed(2) + ' ' + pts[i][1].toFixed(2) + ' ' + mid(pts[i], pts[(i + 1) % 40]).join(' ');
      let dots = '';
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        dots += '<circle cx="' + (Math.cos(a) * 26).toFixed(2) + '" cy="' + (Math.sin(a) * 26).toFixed(2) + '" r="1.2"/>';
      }
      // Paper plane soaring over double tide wave
      const plane = 'M-13 0 L14 -13 L4 7 L-1 0.5 Z M-1 0.5 L14 -13';
      const waves = 'M-16 11 Q-8 6 0 11 T16 11 M-13 17 Q-6 13 1 17 T14 17';
      const crack = 'L2 -60 L-3 -32 L4 -14 L-4 4 L3 22 L-2 60';
      return '<svg viewBox="-50 -50 100 100" aria-hidden="true"><defs>' +
        '<radialGradient id="cvWax" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#c6535d"/><stop offset=".5" stop-color="#9e303e"/><stop offset="1" stop-color="#6e1b26"/></radialGradient>' +
        '<radialGradient id="cvWaxIn" cx="62%" cy="66%" r="72%"><stop offset="0" stop-color="#ab3846"/><stop offset="1" stop-color="#7f2330"/></radialGradient>' +
        '<clipPath id="cvSealL"><path d="M-60 -60 ' + crack + ' L-60 60Z"/></clipPath>' +
        '<clipPath id="cvSealR"><path d="M60 -60 ' + crack + ' L60 60Z"/></clipPath>' +
        '<g id="cvSealArt"><path d="' + d + '" fill="url(#cvWax)"/><path d="' + d + '" fill="none" stroke="rgba(60,8,18,.35)" stroke-width="1"/>' +
        '<circle r="31.5" fill="url(#cvWaxIn)"/>' +
        '<circle r="31.5" fill="none" stroke="rgba(255,212,210,.34)" stroke-width="1.4" stroke-dasharray="58 200" transform="rotate(190)"/>' +
        '<circle r="32" fill="none" stroke="rgba(52,4,14,.42)" stroke-width="1.4" stroke-dasharray="58 200" transform="rotate(10)"/>' +
        '<g fill="rgba(255,204,200,.3)">' + dots + '</g>' +
        '<path d="' + plane + '" transform="translate(.8 .8)" fill="none" stroke="rgba(52,4,14,.52)" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<path d="' + plane + '" fill="#b44250" stroke="rgba(255,222,214,.6)" stroke-width=".85" stroke-linejoin="round"/>' +
        '<path d="' + waves + '" fill="none" stroke="rgba(255,222,214,.55)" stroke-width="1.3" stroke-linecap="round"/>' +
        '<ellipse cx="-19" cy="-24" rx="11" ry="4.5" transform="rotate(-32 -19 -24)" fill="rgba(255,238,236,.22)"/></g></defs>' +
        '<g class="half hl" clip-path="url(#cvSealL)"><use href="#cvSealArt"/></g>' +
        '<g class="half hr" clip-path="url(#cvSealR)"><use href="#cvSealArt"/></g></svg>';
    }

    function makeHydrangeaSprigSvg() {
      // Qingdao early-summer sky-blue coastal hydrangea sprig
      let s = '<svg viewBox="0 0 124 66" aria-hidden="true">';
      s += '<path d="M8 54 Q46 42 96 22" fill="none" stroke="#6d8c76" stroke-width="1.6" stroke-linecap="round"/>';
      s += '<path d="M24 49 Q52 44 82 34" fill="none" stroke="#7d9c84" stroke-width="1.2" stroke-linecap="round"/>';
      s += '<ellipse cx="42" cy="45" rx="12" ry="4.2" transform="rotate(-22 42 45)" fill="#7fa384"/>';
      s += '<ellipse cx="56" cy="50" rx="10" ry="3.4" transform="rotate(12 56 50)" fill="#6f9476"/>';
      const buds = [[86,20],[96,15],[104,24],[92,29],[78,28],[108,16],[84,12],[99,31],[72,35],[89,37],[112,24]];
      const cols = ['#8ecae6', '#a8d8f0', '#79b8da', '#cde9f6', '#b8d4ec'];
      buds.forEach(function (pt, idx) {
        const col = cols[idx % cols.length];
        s += '<g transform="translate(' + pt[0] + ',' + pt[1] + ')">' +
          '<circle cx="-3" cy="0" r="3.1" fill="' + col + '"/>' +
          '<circle cx="3" cy="0" r="3.1" fill="' + col + '"/>' +
          '<circle cx="0" cy="-3" r="3.1" fill="' + col + '"/>' +
          '<circle cx="0" cy="3" r="3.1" fill="' + col + '"/>' +
          '<circle r="1.2" fill="#fff7e2"/></g>';
      });
      return s + '</svg>';
    }

    function makePostmarkSvg() {
      return '<svg viewBox="-70 0 170 100" aria-hidden="true"><defs><path id="cvPmRing" d="M50 14 a36 36 0 1 1 -0.1 0"/></defs>' +
        '<g fill="none" stroke="rgba(42,84,116,.52)" stroke-width="1.4"><circle cx="50" cy="50" r="40"/><circle cx="50" cy="50" r="29"/>' +
        '<path d="M-66 34 q8 -6 16 0 t16 0 t16 0 t16 0 t16 0"/><path d="M-66 50 q8 -6 16 0 t16 0 t16 0 t16 0 t16 0"/><path d="M-66 66 q8 -6 16 0 t16 0 t16 0 t16 0 t16 0"/></g>' +
        '<text font-size="8.0" letter-spacing="1.4" fill="rgba(42,84,116,.66)" font-family=\'' + SERIF + '\'><textPath href="#cvPmRing">中国石油大学(华东) · 唐岛湾畔 · 潮汐来信 ·</textPath></text>' +
        '<text x="50" y="47" text-anchor="middle" font-size="10.5" fill="rgba(42,84,116,.7)" font-family=\'' + SERIF + '\'>唐岛湾</text>' +
        '<text x="50" y="61" text-anchor="middle" font-size="8" letter-spacing="1" fill="rgba(42,84,116,.58)" font-family="Georgia,serif">18:20</text></svg>';
    }

    function makeStampSvg() {
      // Qingdao coastal lighthouse & blue sea postage stamp
      return '<svg viewBox="0 0 40 50" aria-hidden="true"><defs><linearGradient id="cvStSky" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#87bdd8"/><stop offset=".58" stop-color="#f3dfc4"/><stop offset="1" stop-color="#3c84a8"/></linearGradient></defs>' +
        '<rect width="40" height="50" fill="url(#cvStSky)"/>' +
        '<rect y="31" width="40" height="19" fill="#3a80a4"/>' +
        '<path d="M0 35 Q10 33 20 35 T40 35 M4 40 Q14 38 24 40 T40 40" fill="none" stroke="rgba(255,255,255,.55)" stroke-width=".8"/>' +
        '<circle cx="12" cy="14" r="5" fill="rgba(255,244,210,.92)"/>' +
        '<rect x="27" y="19" width="4.4" height="13" fill="#faf4e8" stroke="#364860" stroke-width=".5"/>' +
        '<rect x="27" y="22.5" width="4.4" height="2.8" fill="#c84b4e"/>' +
        '<rect x="27" y="27.5" width="4.4" height="2.5" fill="#c84b4e"/>' +
        '<polygon points="26.5,19 29.2,15.5 31.9,19" fill="#c84b4e"/>' +
        '<path d="M6 21 L22 14 L16 25 L13 21 Z" fill="#fffaf0" stroke="#3c5674" stroke-width=".6" stroke-linejoin="round"/>' +
        '<text x="3.5" y="47" font-size="6.4" fill="#fff8ea" font-family=\'' + SERIF + '\'>琴岛·肆年</text></svg>';
    }

    function makePocketSvg(grainUrl) {
      return '<svg class="cv-pocket" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true"><defs>' +
        '<linearGradient id="cvPkS" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f5ece0"/><stop offset="1" stop-color="#ebdfca"/></linearGradient>' +
        '<linearGradient id="cvPkS2" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#f2e8d6"/><stop offset="1" stop-color="#e8dac2"/></linearGradient>' +
        '<linearGradient id="cvPkB" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#f9f2e4"/><stop offset="1" stop-color="#f0e4ce"/></linearGradient>' +
        '<pattern id="cvPkG" patternUnits="userSpaceOnUse" width="80" height="80"><image href="' + grainUrl + '" width="80" height="80"/></pattern></defs>' +
        '<path d="M0 0 L148 114 L0 200 Z" fill="url(#cvPkS)"/><path d="M300 0 L152 114 L300 200 Z" fill="url(#cvPkS2)"/>' +
        '<path d="M0 200 L150 94 L300 200 Z" fill="url(#cvPkB)"/>' +
        '<path d="M0 0 L148 114 L0 200 Z M300 0 L152 114 L300 200 Z M0 200 L150 94 L300 200 Z" fill="url(#cvPkG)"/>' +
        '<path d="M0 200 L150 94 L300 200" fill="none" stroke="rgba(120,130,126,.28)" stroke-width="1"/>' +
        '<path d="M0 0 L148 114 M300 0 L152 114" fill="none" stroke="rgba(120,130,126,.16)" stroke-width="1"/></svg>';
    }

    function makeFlapSvg(cls, isInner, grainUrl) {
      const d = isInner ? 'M0 200 L300 200 L150 86 Z' : 'M0 0 L300 0 L150 114 Z';
      const inner = isInner
        ? '<defs><pattern id="cvLin" patternUnits="userSpaceOnUse" width="20" height="12"><rect width="20" height="12" fill="#a8cbd6"/><path d="M0 7 Q5 3 10 7 T20 7" fill="none" stroke="rgba(255,255,255,.42)" stroke-width="1.1"/></pattern></defs><path d="' + d + '" fill="url(#cvLin)"/><path d="M0 200 L150 86 L300 200" fill="none" stroke="rgba(74,116,136,.35)" stroke-width="1.2"/>'
        : '<defs><linearGradient id="cvFlO" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0e5d1"/><stop offset="1" stop-color="#f8f0e2"/></linearGradient><pattern id="cvFlG" patternUnits="userSpaceOnUse" width="80" height="80"><image href="' + grainUrl + '" width="80" height="80"/></pattern></defs><path d="' + d + '" fill="url(#cvFlO)"/><path d="' + d + '" fill="url(#cvFlG)"/><path d="M0 0 L150 114 L300 0" fill="none" stroke="rgba(120,130,126,.3)" stroke-width="1"/>';
      return '<svg class="' + cls + '" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true">' + inner + '</svg>';
    }

    function makeLeafShadow(cls) {
      let s = '<svg class="cv-leaves ' + cls + '" viewBox="0 0 200 160" aria-hidden="true"><g fill="#2d4c52" stroke="#2d4c52" stroke-linecap="round">';
      for (let i = 0; i < 4; i++) {
        const x0 = rng() * 30, y0 = rng() * 30, x1 = 60 + rng() * 120, y1 = 30 + rng() * 120;
        const cx = (x0 + x1) / 2 + (rng() - 0.5) * 50, cy = (y0 + y1) / 2 + (rng() - 0.5) * 50;
        s += '<path d="M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + '" fill="none" stroke-width="1.6"/>';
        for (let j = 0; j < 9; j++) {
          const u = 0.2 + j * 0.09, inv = 1 - u;
          const lx = inv * inv * x0 + 2 * inv * u * cx + u * u * x1;
          const ly = inv * inv * y0 + 2 * inv * u * cy + u * u * y1;
          const rot = (rng() - 0.5) * 120 + (j % 2 ? 50 : -50);
          const sz = 9 + rng() * 9;
          s += '<path d="M0 0 Q' + (sz * 0.5).toFixed(1) + ' -' + (sz * 0.28).toFixed(1) + ' ' + sz.toFixed(1) + ' 0 Q' + (sz * 0.5).toFixed(1) + ' ' + (sz * 0.28).toFixed(1) + ' 0 0Z" stroke="none" transform="translate(' + lx.toFixed(1) + ' ' + ly.toFixed(1) + ') rotate(' + rot.toFixed(0) + ')"/>';
        }
      }
      return s + '</g></svg>';
    }

    function startCoverAtmo(canvas) {
      const ctx = canvas.getContext('2d');
      const makeBokeh = function (r, g, b) {
        const c = document.createElement('canvas'); c.width = c.height = 64;
        const k = c.getContext('2d'), gr = k.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',.9)');
        gr.addColorStop(0.55, 'rgba(' + r + ',' + g + ',' + b + ',.32)');
        gr.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
        k.fillStyle = gr; k.fillRect(0, 0, 64, 64);
        return c;
      };
      const bGold = makeBokeh(255, 224, 166);
      const bMist = makeBokeh(214, 242, 252);
      const bRing = (function () {
        const c = document.createElement('canvas'); c.width = c.height = 64;
        const k = c.getContext('2d');
        k.strokeStyle = 'rgba(230,248,255,.78)'; k.lineWidth = 2;
        k.beginPath(); k.arc(32, 32, 28, 0, Math.PI * 2); k.stroke();
        return c;
      })();

      const orbs = Array.from({ length: 18 }, function (_, i) {
        return { x: rng(), y: rng(), r: 0.025 + rng() * 0.08, a: 0.06 + rng() * 0.14, vx: (rng() - 0.5) * 0.006, vy: -(0.003 + rng() * 0.007), ph: rng() * 6.28, img: i % 5 === 0 ? bRing : i % 2 ? bGold : bMist };
      });
      const sparks = Array.from({ length: 42 }, function () {
        return { x: 0.3 + rng() * 0.7, y: rng() * 0.85, r: 0.6 + rng() * 1.4, a: 0.24 + rng() * 0.45, vx: -(0.002 + rng() * 0.006), vy: (rng() - 0.6) * 0.006, ph: rng() * 6.28 };
      });
      const petals = Array.from({ length: 8 }, function () {
        return { x: rng(), y: rng() * 1.2 - 0.2, s: 4 + rng() * 5, rot: rng() * 6.28, vr: (rng() - 0.5) * 1.2, fl: rng() * 6.28, vf: 1.2 + rng() * 1.6, vx: 0.012 + rng() * 0.02, vy: 0.02 + rng() * 0.028, col: ['#fff8f4', '#e2f2fa', '#fce4e8'][Math.floor(rng() * 3) % 3] };
      });

      let w = 0, h = 0, raf = 0, last = 0, elapsed = 0;
      function resize() {
        const dpr = Math.min(1.5, window.devicePixelRatio || 1);
        w = canvas.clientWidth; h = canvas.clientHeight;
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      function frame(now) {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
        last = now; elapsed += dt;
        ctx.clearRect(0, 0, w, h);
        const sc = Math.min(w, h);
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < orbs.length; i++) {
          const m = orbs[i];
          m.x += m.vx * dt; m.y += m.vy * dt;
          if (m.y < -0.15) { m.y = 1.12; m.x = rng(); }
          if (m.x < -0.15) m.x = 1.1; if (m.x > 1.15) m.x = -0.1;
          const r = m.r * sc * (1 + 0.06 * Math.sin(elapsed * 0.7 + m.ph));
          ctx.globalAlpha = m.a * (0.7 + 0.3 * Math.sin(elapsed * 0.5 + m.ph));
          ctx.drawImage(m.img, m.x * w - r, m.y * h - r, r * 2, r * 2);
        }
        for (let i = 0; i < sparks.length; i++) {
          const m = sparks[i];
          m.x += (m.vx + Math.sin(elapsed * 0.4 + m.ph) * 0.002) * dt;
          m.y += (m.vy + Math.cos(elapsed * 0.3 + m.ph) * 0.002) * dt;
          if (m.x < 0.25) m.x = 1.02; if (m.y < -0.02) m.y = 0.86; if (m.y > 0.9) m.y = 0;
          ctx.globalAlpha = m.a * (0.55 + 0.45 * Math.sin(elapsed * 1.4 + m.ph * 3));
          ctx.drawImage(bMist, m.x * w - m.r * 2, m.y * h - m.r * 2, m.r * 4, m.r * 4);
        }
        ctx.globalCompositeOperation = 'source-over';
        for (let i = 0; i < petals.length; i++) {
          const m = petals[i];
          m.x += (m.vx + Math.sin(elapsed * 0.8 + m.fl) * 0.01) * dt;
          m.y += m.vy * dt; m.rot += m.vr * dt; m.fl += m.vf * dt;
          if (m.y > 1.08) { m.y = -0.08; m.x = rng() * 0.9 - 0.1; }
          if (m.x > 1.08) m.x = -0.06;
          ctx.save(); ctx.translate(m.x * w, m.y * h); ctx.rotate(m.rot); ctx.scale(Math.cos(m.fl), 1);
          ctx.globalAlpha = 0.82; ctx.fillStyle = m.col;
          ctx.beginPath(); ctx.moveTo(0, -m.s); ctx.quadraticCurveTo(m.s * 0.95, -m.s * 0.15, 0, m.s);
          ctx.quadraticCurveTo(-m.s * 0.95, -m.s * 0.15, 0, -m.s); ctx.fill(); ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
      return {
        start: function () { resize(); window.addEventListener('resize', resize); last = performance.now(); raf = requestAnimationFrame(frame); },
        stop: function () { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); }
      };
    }

    const style = document.createElement('style');
    style.textContent = COVER_CSS;
    document.head.appendChild(style);

    const grainCss = makePaperGrain();
    const grainUrl = grainCss.slice(4, -1);

    const cover = document.createElement('div');
    cover.id = 'cover';
    cover.style.setProperty('--grain', grainCss);
    const nanoDawn = global.TIDE_NANO_ART && global.TIDE_NANO_ART.dawn;
    cover.innerHTML =
      (nanoDawn ? '<div class="cv-artbg" style="background-image:url(' + nanoDawn + ')" aria-hidden="true"></div><div class="cv-artveil" aria-hidden="true"></div>' : '') +
      '<div class="cv-window" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
      '<div class="cv-beams" aria-hidden="true"></div>' +
      makeLeafShadow('') + makeLeafShadow('r') +
      '<div class="cv-grain"></div>' +
      '<svg class="cv-horizon" viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden="true">' +
        // Delicate watercolor coastal silhouettes of Qingdao Lighthouse (left) and Creating Sun Sculpture (right)
        '<g fill="rgba(72,118,154,.24)">' +
          '<path d="M132 132 L136 84 L144 84 L148 132 Z M133 84 L140 70 L147 84 Z"/>' +
          '<circle cx="140" cy="78" r="14" fill="rgba(255,232,172,.35)"/>' +
          '<path d="M1268 132 Q1258 104 1272 86 M1292 132 Q1302 104 1288 86" fill="none" stroke="rgba(148,108,74,.30)" stroke-width="4" stroke-linecap="round"/>' +
          '<circle cx="1280" cy="82" r="9" fill="rgba(255,216,136,.42)"/>' +
        '</g>' +
        '<path class="w-a" d="M-40 132 Q180 86 420 124 T920 118 T1480 126 L1480 230 L-40 230 Z" fill="rgba(104,168,204,.22)"/>' +
        '<path class="w-b" d="M-40 156 Q220 122 520 152 T1060 144 T1480 156 L1480 230 L-40 230 Z" fill="rgba(72,138,180,.26)"/>' +
        '<path class="w-a" d="M-40 182 Q260 162 600 182 T1200 176 T1480 184 L1480 230 L-40 230 Z" fill="rgba(48,108,152,.22)"/>' +
      '</svg>' +
      '<canvas class="cv-atmo" aria-hidden="true"></canvas>' +
      '<header class="cv-head"><div class="cv-crest">✦ 中国石油大学（华东） · 惟真惟实 ✦</div><div class="cv-kicker">' + brand.kicker + '</div><h1>' + brand.title + '</h1><div class="cv-en">' + brand.english + '</div></header>' +
      '<div class="cv-stage"><div class="cv-float"><div class="cv-env">' +
        '<div class="cv-shadow"></div><div class="cv-back"></div>' +
        '<div class="cv-letter">' +
          '<div class="cv-panel cv-top">' +
            '<div class="cv-date ln" style="--d:0">写于　十八岁初秋 · 唐岛湾畔</div>' +
            '<p class="ln" style="--d:1">展信佳：</p>' +
            '<p class="ln ind" style="--d:2">这是一封乘着唐岛湾海风写了四年的信。</p>' +
            '<p class="ln ind" style="--d:3">它从听见第一声潮汐的书桌出发，</p>' +
            '<p class="ln ind" style="--d:4">穿过创造太阳、星夜操场与书馆雨廊，</p>' +
          '</div>' +
          '<div class="cv-panel cv-bot">' +
            '<p class="ln ind" style="--d:5">在黄海日出的清晨，落到你手里。</p>' +
            '<p class="ln sign" style="--d:6">—— 一架海风纸飞机</p>' +
            '<p class="ln ps" style="--d:7">附：鼠标、空格、触摸、倾斜都会用到；<br>已内置离线滨海 Lo-Fi 声景，建议开启声音。</p>' +
            '<div class="cv-acts ln" style="--d:8"></div>' +
            '<svg class="cv-mark" viewBox="0 0 40 30" aria-hidden="true"><path d="M2 16 L38 2 L27 28 L20 18 Z M20 18 L38 2" fill="none" stroke="#366684" stroke-width="1.2" stroke-linejoin="round"/></svg>' +
          '</div>' +
        '</div>' +
        makePocketSvg(grainUrl) +
        '<div class="cv-addr">致　四年后看海的你<small>to you by the sea, four years from now</small></div>' +
        '<div class="cv-stamp">' + makeStampSvg() + '</div>' +
        '<div class="cv-post">' + makePostmarkSvg() + '</div>' +
        '<div class="cv-flap">' + makeFlapSvg('out', false, grainUrl) + makeFlapSvg('in', true, grainUrl) + '</div>' +
        '<div class="cv-twine"></div>' +
        '<div class="cv-sprig">' + makeHydrangeaSprigSvg() + '</div>' +
        '<button class="cv-seal" type="button" aria-label="拆开这封潮汐来信">' + makeWaxSealSvg() + '</button>' +
      '</div></div></div>' +
      '<div class="cv-hint">轻触火漆，拆开这封来自海风的信</div>' +
      '<div class="cv-quick">' +
        '<button class="cv-qbtn" type="button" id="cvQuickGuide">山海校园档案</button>' +
        '<button class="cv-qbtn" type="button" id="cvQuickMap">等距校园地图</button>' +
      '</div>' +
      '<div class="cv-bloom"></div>';

    document.body.appendChild(cover);

    // 无缝移除首字节加载占位信封，保持零闪烁衔接
    const bootCover = document.getElementById('bootCover');
    if (bootCover) {
      bootCover.classList.add('fade');
      setTimeout(function () { bootCover.remove(); }, 420);
    }

    const acts = cover.querySelector('.cv-acts');
    const recv = startEl.querySelector('.recv');
    if (recv) {
      acts.before(recv);
      recv.classList.add('ln');
      recv.style.setProperty('--d', '7.5');
    }
    startBtn.textContent = '启　程';
    acts.appendChild(startBtn);

    const mapBtn = document.createElement('button');
    mapBtn.type = 'button';
    mapBtn.className = 'cv-linkbtn';
    mapBtn.textContent = '山海地图';
    mapBtn.addEventListener('click', function () { openMap(); });
    acts.appendChild(mapBtn);

    const guideBtn = document.createElement('button');
    guideBtn.type = 'button';
    guideBtn.className = 'cv-linkbtn';
    guideBtn.textContent = '校园档案';
    guideBtn.addEventListener('click', function () { openGuide(); });
    acts.appendChild(guideBtn);

    const qGuide = cover.querySelector('#cvQuickGuide');
    const qMap = cover.querySelector('#cvQuickMap');
    if (qGuide) qGuide.addEventListener('click', function (e) { e.stopPropagation(); openGuide(); });
    if (qMap) qMap.addEventListener('click', function (e) { e.stopPropagation(); openMap(); });

    const atmo = startCoverAtmo(cover.querySelector('canvas'));
    atmo.start();

    const env = cover.querySelector('.cv-env');
    const letter = cover.querySelector('.cv-letter');
    const seal = cover.querySelector('.cv-seal');
    const stage = cover.querySelector('.cv-stage');
    if (reduced) cover.classList.add('fast');

    let gone = false, opened = false, phase = 0, timers = [];
    const speed = reduced ? 0.35 : 1;
    const sched = function (ms, fn) { timers.push(setTimeout(fn, ms * speed)); };

    function centerLetter() {
      if (gone) return;
      const r = stage.getBoundingClientRect();
      const totalH = letter.offsetHeight * 2;
      const topY = r.top + r.height * 0.06 - 0.44 * totalH;
      const dy = Math.round((window.innerHeight - totalH) / 2 - topY);
      env.style.setProperty('--dy', dy + 'px');
    }

    const steps = [
      [0, function () { phase = 1; cover.classList.add('p1'); }],
      [460, function () { phase = 2; cover.classList.add('p2'); playArp([62, 66, 69, 74], { vel: 0.045, dur: 2.8, type: 'sine' }); }],
      [940, function () { cover.classList.add('p2b'); }],
      [1340, function () { phase = 3; cover.classList.add('p3'); playPaper({ vel: 0.1 }); if (global.TideSFX) global.TideSFX.paperSlide(); }],
      [2300, function () { centerLetter(); phase = 4; cover.classList.add('p4'); playPaper({ vel: 0.12 }); playPaper({ vel: 0.08, at: 0.35 }); if (global.TideSFX) global.TideSFX.paperUnfold(2); }],
      [3350, function () { phase = 5; cover.classList.add('p5'); playTone(74, { vel: 0.03, dur: 3.2, type: 'sine' }); }],
      [3350 + 9 * 440, function () { phase = 6; if (document.activeElement === document.body || document.activeElement === seal) startBtn.focus({ preventScroll: true }); }]
    ];

    function openEnvelope() {
      if (opened) return;
      opened = true;
      env.style.setProperty('--rx', '0deg');
      env.style.setProperty('--ry', '0deg');
      startAudio();
      playPaper({ vel: 0.16 });
      if (global.TideSFX) global.TideSFX.waxSeal();
      steps.forEach(function (pair) { sched(pair[0], pair[1]); });
    }

    if (!reduced) {
      cover.addEventListener('pointermove', function (e) {
        if (opened || gone) return;
        const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
        env.style.setProperty('--rx', (-ny * 4.5).toFixed(2) + 'deg');
        env.style.setProperty('--ry', (nx * 6.0).toFixed(2) + 'deg');
      });
      cover.addEventListener('pointerleave', function () {
        if (opened || gone) return;
        env.style.setProperty('--rx', '0deg');
        env.style.setProperty('--ry', '0deg');
      });
    }

    function fastForward() {
      if (phase < 1 || phase >= 5) return;
      timers.forEach(clearTimeout);
      timers = [];
      cover.classList.add('fast');
      const cut = [0, 0, 460, 1340, 2300][phase];
      steps.filter(function (pair) { return pair[0] > cut; }).forEach(function (pair, idx) {
        timers.push(setTimeout(pair[1], 80 + idx * 130));
      });
    }

    cover.addEventListener('click', function (e) {
      if (e.target.closest('button:not(.cv-seal)')) return;
      opened ? fastForward() : openEnvelope();
    });
    window.addEventListener('resize', function () { if (phase >= 4) centerLetter(); });

    let trusted = true;
    startBtn.addEventListener('click', function (e) { trusted = e.isTrusted; });

    function dismiss() {
      if (gone) return;
      gone = true;
      timers.forEach(clearTimeout);
      const cleanup = function () { atmo.stop(); cover.remove(); };
      if (!trusted) { cleanup(); return; }
      if (global.TideSFX) global.TideSFX.whooshLaunch(true);
      cover.classList.add('leaving');
      setTimeout(function () { cover.classList.add('gone'); }, 650);
      setTimeout(cleanup, 1950);
    }

    new MutationObserver(function () {
      if (startEl.style.display === 'none') dismiss();
    }).observe(startEl, { attributes: true, attributeFilter: ['style'] });

    // 如果用户在脚本加载期间已轻触火漆信封，则挂载后自动无缝拆信
    if (global.__bootSealClicked) {
      global.__bootSealClicked = false;
      setTimeout(openEnvelope, 80);
    }
  };
})(window);
