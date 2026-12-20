/**
 * 潮汐来信 · TideLetter
 * 「山海校园志」校园档案与导览板块 (src/ui/campus-guide.js)
 * 紧扣 AIPC26 赛题一「我的校园」：清晰呈现校园概况、山海特色优势、四季校园生活、标志性地标直达与集章进度
 */
(function (global) {
  'use strict';

  const GUIDE_CSS = [
    '#cguide{position:fixed;inset:0;z-index:11;display:none;align-items:center;justify-content:center;',
    'background:rgba(7,14,28,.68);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);',
    'opacity:0;transition:opacity .32s ease;padding:16px;touch-action:auto}',
    '#cguide.show{display:flex}#cguide.in{opacity:1}',
    '#cguide .cg-panel{position:relative;width:min(94vw,920px);max-height:90vh;display:flex;flex-direction:column;',
    'border-radius:18px;background:linear-gradient(165deg,rgba(15,30,56,.94),rgba(9,18,36,.97));',
    'border:1px solid rgba(255,226,168,.26);box-shadow:0 30px 88px rgba(0,0,0,.62),inset 0 1px 0 rgba(255,248,228,.18);color:#f3f5fa;',
    'transform:translateY(14px) scale(.985);transition:transform .35s cubic-bezier(.2,.8,.2,1);overflow:hidden}',
    '#cguide.in .cg-panel{transform:none}',
    '#cguide .cg-hero{position:relative;padding:20px 24px 14px;border-bottom:1px solid rgba(255,226,168,.2);overflow:hidden;',
    'background:radial-gradient(ellipse at 85% 0%,rgba(98,184,218,.22),transparent 58%),radial-gradient(ellipse at 12% 100%,rgba(255,204,138,.12),transparent 55%)}',
    '#cguide .cg-hero-art{position:absolute;inset:0;background-size:cover;background-position:center 46%;opacity:.28;pointer-events:none;filter:saturate(1.15)}',
    '#cguide .cg-hero>*:not(.cg-hero-art){position:relative;z-index:1}',
    '#cguide .cg-gallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:0 0 14px}',
    '#cguide .cg-gcard{border-radius:12px;overflow:hidden;border:1px solid rgba(255,226,168,.24);background:rgba(12,24,44,.6)}',
    '#cguide .cg-gcard img{width:100%;height:106px;object-fit:cover;display:block}',
    '#cguide .cg-gcard span{display:block;padding:6px 10px;font-size:12px;letter-spacing:.08em;color:#ffe6b4;text-align:center}',
    '#cguide .cg-top{display:flex;align-items:flex-start;gap:12px}',
    '#cguide .cg-badge{display:inline-flex;align-items:center;gap:6px;font-size:11px;letter-spacing:.18em;',
    'color:#a8e1f5;background:rgba(104,194,226,.14);border:1px solid rgba(140,214,240,.3);',
    'padding:3px 10px;border-radius:999px;margin-bottom:8px}',
    '#cguide .cg-title{margin:0;font-size:clamp(20px,2.8vw,28px);font-weight:500;letter-spacing:.18em;color:#fff8ec}',
    '#cguide .cg-sub{margin:5px 0 0;font-size:13px;letter-spacing:.12em;color:rgba(220,235,248,.72)}',
    '#cguide .cg-x{margin-left:auto;width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,.22);',
    'background:rgba(255,255,255,.06);color:#fff;font:inherit;font-size:20px;line-height:1;cursor:pointer;flex:none}',
    '#cguide .cg-x:hover{background:rgba(255,255,255,.16)}',
    '#cguide .cg-tabs{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}',
    '#cguide .cg-tab{font:inherit;font-size:13px;letter-spacing:.14em;padding:7px 15px;border-radius:999px;cursor:pointer;',
    'color:rgba(235,242,252,.78);background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);transition:all .22s}',
    '#cguide .cg-tab:hover{background:rgba(255,255,255,.12);color:#fff}',
    '#cguide .cg-tab.on{color:#122036;background:linear-gradient(135deg,#ffe7aa,#f5c56b);border-color:#ffe7aa;font-weight:600;box-shadow:0 4px 16px rgba(255,212,126,.34)}',
    '#cguide .cg-body{flex:1;overflow-y:auto;padding:20px 24px 18px;line-height:1.8;user-select:text;-webkit-user-select:text;scrollbar-width:thin;scrollbar-color:rgba(130,196,226,.35) transparent}',
    '#cguide .cg-body::-webkit-scrollbar{width:7px}#cguide .cg-body::-webkit-scrollbar-track{background:transparent}',
    '#cguide .cg-body::-webkit-scrollbar-thumb{background:rgba(130,196,226,.34);border-radius:999px}',
    '#cguide .cg-pane{display:none;animation:cgFade .28s ease}#cguide .cg-pane.on{display:block}',
    '@keyframes cgFade{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}',
    '#cguide .cg-lead{margin:0 0 16px;font-size:15px;color:rgba(242,247,255,.9);letter-spacing:.05em}',
    '#cguide .cg-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:16px}',
    '#cguide .cg-stat{padding:12px 10px;border-radius:12px;text-align:center;background:rgba(255,255,255,.045);',
    'border:1px solid rgba(176,222,245,.15)}',
    '#cguide .cg-stat b{display:block;font-size:21px;color:#ffd98a;letter-spacing:.06em;font-weight:600}',
    '#cguide .cg-stat span{display:block;margin-top:4px;font-size:12px;color:rgba(220,235,248,.74)}',
    '#cguide .cg-tags{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}',
    '#cguide .cg-tags i{font-style:normal;font-size:12px;letter-spacing:.1em;padding:4px 11px;border-radius:999px;',
    'background:rgba(98,184,218,.14);border:1px solid rgba(140,214,240,.26);color:#bce8f8}',
    '#cguide .cg-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}',
    '#cguide .cg-card{padding:16px;border-radius:14px;background:rgba(255,255,255,.045);border:1px solid rgba(176,222,245,.16);transition:transform .22s,border-color .22s,background .22s}',
    '#cguide .cg-card:hover{transform:translateY(-2px);background:rgba(126,204,232,.08);border-color:rgba(255,217,138,.42)}',
    '#cguide .cg-card .ic{font-size:22px;margin-bottom:6px}',
    '#cguide .cg-card h3{margin:0 0 6px;font-size:15px;font-weight:600;color:#ffe6b2;letter-spacing:.08em}',
    '#cguide .cg-card p{margin:0;font-size:13.5px;color:rgba(232,240,250,.82);line-height:1.72}',
    '#cguide .cg-timeline{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}',
    '#cguide .cg-season{padding:14px 16px;border-radius:14px;background:rgba(255,255,255,.045);border-left:3px solid #72c4df}',
    '#cguide .cg-season .meta{display:flex;justify-content:space-between;font-size:12px;color:#9ed8ec;letter-spacing:.08em;margin-bottom:4px}',
    '#cguide .cg-season h4{margin:0 0 5px;font-size:15px;color:#fff6e4;font-weight:500;letter-spacing:.08em}',
    '#cguide .cg-season p{margin:0;font-size:13px;color:rgba(230,238,248,.8);line-height:1.7}',
    '#cguide .cg-marks{display:flex;flex-direction:column;gap:10px}',
    '#cguide .cg-mark{display:flex;align-items:center;gap:14px;padding:12px 15px;border-radius:14px;',
    'background:rgba(255,255,255,.045);border:1px solid rgba(176,222,245,.16);transition:border-color .2s,background .2s}',
    '#cguide .cg-mark:hover{background:rgba(126,204,232,.1);border-color:rgba(255,217,138,.45)}',
    '#cguide .cg-st{width:40px;height:40px;border-radius:50%;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;',
    'border:1.8px dashed rgba(255,255,255,.32);color:rgba(255,255,255,.5);font-size:15px;font-weight:600}',
    '#cguide .cg-st.on{border-style:solid;border-color:#ff8f99;color:#ff9ba4;background:rgba(200,69,90,.16)}',
    '#cguide .cg-mi{flex:1;min-width:0}',
    '#cguide .cg-mi b{font-size:15px;font-weight:500;color:#fff7e6;letter-spacing:.08em}',
    '#cguide .cg-mi small{margin-left:8px;font-size:12px;color:#9cd6ea;letter-spacing:.06em}',
    '#cguide .cg-mi p{margin:3px 0 0;font-size:13px;color:rgba(225,235,246,.78);line-height:1.55}',
    '#cguide .cg-go{font:inherit;font-size:13px;letter-spacing:.12em;padding:7px 14px;border-radius:999px;cursor:pointer;flex:none;',
    'background:rgba(255,217,138,.16);color:#ffe4a8;border:1px solid rgba(255,217,138,.45);transition:all .2s}',
    '#cguide .cg-go:hover{background:#ffd98a;color:#142238}',
    '#cguide .cg-foot{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;',
    'padding:12px 24px;border-top:1px solid rgba(176,222,245,.14);background:rgba(7,12,24,.55);font-size:12px;color:rgba(215,230,245,.68)}',
    '#cguide .cg-foot kbd{font-family:ui-monospace,monospace;font-size:11px;padding:2px 6px;border-radius:4px;',
    'background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);color:#ffe4a8;margin:0 2px}',
    '@media (max-width:720px){#cguide .cg-stats{grid-template-columns:repeat(2,1fr)}#cguide .cg-cards,#cguide .cg-timeline{grid-template-columns:1fr}#cguide .cg-mark{flex-wrap:wrap}}'
  ].join('');

  global.mountCampusGuide = function (opts) {
    const cfg = global.TIDELETTER_CONFIG;
    if (!cfg) return { open: function () {}, close: function () {}, isOpen: function () { return false; } };

    const chapters = opts.chapters || [];
    const onJump = opts.onJump || function () {};
    const getStamps = opts.getStamps || function () { return {}; };
    const setPaused = opts.setPaused || function () {};

    const style = document.createElement('style');
    style.textContent = GUIDE_CSS;
    document.head.appendChild(style);

    const root = document.createElement('div');
    root.id = 'cguide';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', '山海校园志 · 校园档案');

    const g = cfg.guide;
    const b = cfg.brand;
    const art = global.TIDE_NANO_ART || {};
    const heroArtHtml = art.dawn ? '<div class="cg-hero-art" style="background-image:url(' + art.dawn + ')"></div>' : '';
    const galleryHtml = (art.sunset && art.night && art.dawn)
      ? '<div class="cg-gallery">' +
          '<div class="cg-gcard"><img src="' + art.sunset + '" alt="橘子海石大南门"><span>橘子海 · 石大南门</span></div>' +
          '<div class="cg-gcard"><img src="' + art.night + '" alt="月夜听涛讲堂群"><span>月夜听涛 · 讲堂与灯塔</span></div>' +
          '<div class="cg-gcard"><img src="' + art.dawn + '" alt="唐岛湾黎明全景"><span>唐岛湾晨海 · 创造太阳</span></div>' +
        '</div>'
      : '';

    root.innerHTML =
      '<div class="cg-panel">' +
        '<div class="cg-hero">' + heroArtHtml +
          '<div class="cg-top">' +
            '<div>' +
              '<div class="cg-badge">🌊 ' + b.city + ' · ' + b.schoolEn + '</div>' +
              '<h2 class="cg-title">' + b.title + ' · ' + b.schoolName + '</h2>' +
              '<p class="cg-sub">' + b.motto + '　|　' + b.competitionTag + '</p>' +
            '</div>' +
            '<button class="cg-x" type="button" aria-label="关闭校园档案">×</button>' +
          '</div>' +
          '<div class="cg-tabs" role="tablist">' +
            '<button class="cg-tab on" data-tab="overview">校园概况</button>' +
            '<button class="cg-tab" data-tab="features">山海特色</button>' +
            '<button class="cg-tab" data-tab="seasons">四季生活</button>' +
            '<button class="cg-tab" data-tab="landmarks">标志性地标与集章</button>' +
          '</div>' +
        '</div>' +
        '<div class="cg-body">' +
          '<section class="cg-pane on" data-pane="overview">' +
            galleryHtml +
            '<p class="cg-lead">' + g.overview.lead + '</p>' +
            '<div class="cg-stats">' +
              g.overview.stats.map(function (st) {
                return '<div class="cg-stat"><b>' + st.num + '</b><span>' + st.label + '</span></div>';
              }).join('') +
            '</div>' +
            '<div class="cg-tags">' +
              g.overview.tags.map(function (t) { return '<i># ' + t + '</i>'; }).join('') +
            '</div>' +
            '<p class="cg-lead" style="font-size:13.5px;opacity:.82;margin-bottom:0">交互体验说明：点击「启程」即可跟随纸飞机完成 8 幕 40 节拍的青岛山海四年之旅；也可点击上方「标志性地标与集章」或等距地图，直接飞往任意 3D 校园场景体验与检阅。</p>' +
          '</section>' +
          '<section class="cg-pane" data-pane="features">' +
            '<div class="cg-cards">' +
              g.features.map(function (ft) {
                return '<article class="cg-card"><div class="ic">' + ft.icon + '</div><h3>' + ft.title + '</h3><p>' + ft.desc + '</p></article>';
              }).join('') +
            '</div>' +
          '</section>' +
          '<section class="cg-pane" data-pane="seasons">' +
            '<div class="cg-timeline">' +
              g.seasons.map(function (s) {
                return '<div class="cg-season"><div class="meta"><span>' + s.season + '</span><span>' + s.time + '</span></div><h4>' + s.title + '</h4><p>' + s.desc + '</p></div>';
              }).join('') +
            '</div>' +
          '</section>' +
          '<section class="cg-pane" data-pane="landmarks">' +
            '<div class="cg-marks" id="cgMarksList"></div>' +
          '</section>' +
        '</div>' +
        '<div class="cg-foot">' +
          '<span>快捷键：<kbd>G</kbd> 校园档案　<kbd>M</kbd> 山海地图　<kbd>Space</kbd> 按住/轻点互动　<kbd>D</kbd> 40节拍直达面板</span>' +
          '<span>红瓦绿树 · 碧海蓝天</span>' +
        '</div>' +
      '</div>';

    document.body.appendChild(root);

    let openFlag = false;
    let hideTimer = 0;

    function renderMarks() {
      const stamps = getStamps();
      const wrap = root.querySelector('#cgMarksList');
      if (!wrap) return;
      wrap.innerHTML = g.landmarks.map(function (lm) {
        const st = stamps[lm.key];
        const done = st && !st.dim;
        return '<div class="cg-mark">' +
          '<div class="cg-st' + (done ? ' on' : '') + '" title="' + (done ? '已收集：' + st.mark : '待探索') + '">' + lm.stamp + '</div>' +
          '<div class="cg-mi"><b>' + lm.no + ' · ' + lm.name + '</b><small>' + lm.time + (done ? ' · 已盖章(' + st.mark + ')' : '') + '</small><p>' + lm.desc + '</p></div>' +
          '<button class="cg-go" type="button" data-jump-ch="' + lm.ch + '">飞往此处 →</button>' +
        '</div>';
      }).join('');
    }

    function open(defaultTab) {
      if (openFlag) return;
      clearTimeout(hideTimer);
      openFlag = true;
      renderMarks();
      if (defaultTab) switchTab(defaultTab);
      setPaused(true);
      if (global.TideSFX) global.TideSFX.panelOpen();
      root.classList.add('show');
      root.offsetWidth;
      root.classList.add('in');
    }

    function close(silent) {
      if (!openFlag) return;
      openFlag = false;
      setPaused(false);
      if (!silent && global.TideSFX) global.TideSFX.panelClose();
      root.classList.remove('in');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function () { root.classList.remove('show'); }, 330);
    }

    function switchTab(name) {
      root.querySelectorAll('.cg-tab').forEach(function (t) {
        t.classList.toggle('on', t.dataset.tab === name);
      });
      root.querySelectorAll('.cg-pane').forEach(function (p) {
        p.classList.toggle('on', p.dataset.pane === name);
      });
    }

    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'keyup'].forEach(function (ev) {
      root.addEventListener(ev, function (e) { e.stopPropagation(); });
    });

    root.addEventListener('click', function (e) {
      if (e.target === root || e.target.closest('.cg-x')) { close(); return; }
      const tab = e.target.closest('.cg-tab');
      if (tab) { switchTab(tab.dataset.tab); if (global.TideSFX) global.TideSFX.paperSlide(); return; }
      const go = e.target.closest('[data-jump-ch]');
      if (go) {
        const targetCh = chapters.find(function (c) { return c.id === go.dataset.jumpCh; });
        if (targetCh) {
          if (global.TideSFX) global.TideSFX.mapFlyTo();
          close(true);
          onJump(targetCh.beatBase);
        }
      }
    });

    window.addEventListener('keydown', function (e) {
      if (e.target && e.target.closest && e.target.closest('input,textarea,[contenteditable="true"]')) return;
      if (e.key === 'Escape' && openFlag) { close(); return; }
      if (e.code === 'KeyG' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        openFlag ? close() : open();
      }
    });

    ['guideBtn', 'startGuideBtn', 'cardGuideBtn'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', function () { open(); });
    });

    return {
      open: open,
      close: close,
      isOpen: function () { return openFlag; },
      bindButton: function (el, tab) {
        if (el) el.addEventListener('click', function () { open(tab); });
      }
    };
  };
})(window);
