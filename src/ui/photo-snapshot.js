/**
 * 潮汐来信 · TideLetter (中国石油大学（华东）· 唐岛湾精雕版)
 * 一键高清明信片留念截图模块 (src/ui/photo-snapshot.js)
 *
 * 功能：
 *  - 顶部工具栏与终章底部栏提供「留念截图」(快捷键 P) 一键导出当前 3D 校园画面
 *  - 自动合成 WebGL 主画布 (#stage) + 电影镜头炫光层 (#cinemaFx) + 精致鎏金明信片底纹角标
 *  - 纯离线本地 Blob 导出 PNG，附带柔和快门微光与反馈提示
 */
(function (global) {
  'use strict';

  const SNAP_CSS = [
    '#snapToast{position:fixed;left:50%;top:calc(var(--bar) + 14px);z-index:12;transform:translate(-50%,-10px);',
    'padding:8px 18px;border-radius:999px;pointer-events:none;opacity:0;transition:opacity .35s,transform .35s;',
    'background:linear-gradient(135deg,rgba(14,28,54,.88),rgba(10,20,40,.92));backdrop-filter:blur(12px);',
    'border:1px solid rgba(255,226,168,.42);color:#fff6e2;font-size:13px;letter-spacing:.12em;',
    'box-shadow:0 10px 30px rgba(4,10,24,.45)}',
    '#snapToast.show{opacity:1;transform:translate(-50%,0)}',
    '#snapShutter{position:fixed;inset:0;z-index:13;pointer-events:none;background:#fffaf0;opacity:0;transition:opacity .45s ease-out}'
  ].join('');

  global.mountPhotoSnapshot = function (deps) {
    const playTone = (deps && deps.playTone) || function () {};

    const style = document.createElement('style');
    style.textContent = SNAP_CSS;
    document.head.appendChild(style);

    const toast = document.createElement('div');
    toast.id = 'snapToast';
    document.body.appendChild(toast);

    const shutter = document.createElement('div');
    shutter.id = 'snapShutter';
    document.body.appendChild(shutter);

    let toastT = 0;
    function showToast(msg) {
      toast.textContent = msg;
      toast.classList.add('show');
      clearTimeout(toastT);
      toastT = setTimeout(function () { toast.classList.remove('show'); }, 2200);
    }

    function capturePostcard() {
      const stage = document.getElementById('stage');
      if (!stage) return;

      // Subtle shutter flash & warm camera click chime
      shutter.style.transition = 'none';
      shutter.style.opacity = '0.52';
      shutter.offsetWidth;
      shutter.style.transition = 'opacity .48s ease-out';
      shutter.style.opacity = '0';
      if (global.TideSFX && global.TideSFX.cameraShutter) {
        global.TideSFX.cameraShutter();
      } else {
        try { playTone(88, { vel: 0.05, dur: 0.45 }); playTone(93, { vel: 0.035, dur: 0.65, at: 0.05 }); } catch (_) {}
      }

      try {
        const w = stage.width || window.innerWidth;
        const h = stage.height || window.innerHeight;
        const out = document.createElement('canvas');
        out.width = w;
        out.height = h;
        const ctx = out.getContext('2d');

        // 1. Draw main 3D WebGL scene
        ctx.drawImage(stage, 0, 0, w, h);

        // 2. Composite cinema lens flare & sunlit dust layer in screen blend mode
        const fx = document.getElementById('cinemaFx');
        if (fx && fx.width && fx.height) {
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.drawImage(fx, 0, 0, w, h);
          ctx.restore();
        }

        // 3. Subtle museum postcard inner gold frame & poetic bottom-right stamp signature
        const pad = Math.round(Math.min(w, h) * 0.024);
        ctx.strokeStyle = 'rgba(255, 232, 184, 0.36)';
        ctx.lineWidth = Math.max(1.5, w / 900);
        ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

        const fontSize = Math.max(14, Math.round(w * 0.0155));
        ctx.font = '500 ' + fontSize + 'px "Songti SC","STSong","PingFang SC",serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.shadowColor = 'rgba(8, 16, 32, 0.85)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = 'rgba(255, 246, 224, 0.92)';
        const actTitle = (document.getElementById('actTitle') && document.getElementById('actTitle').textContent) || '唐岛湾畔';
        ctx.fillText('✦ 潮汐来信 · 中国石油大学（华东）· ' + actTitle + ' ✦', w - pad * 1.6, h - pad * 1.35);

        const url = out.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = url;
        a.download = '潮汐来信-中国石油大学华东-留念.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        showToast('📸 已保存高清唐岛湾明信片留念 PNG');
      } catch (err) {
        showToast('当前浏览器限制导出，可直接系统截屏留念');
      }
    }

    // Mount sleek camera button inside #tools
    const tools = document.getElementById('tools');
    if (tools) {
      const btn = document.createElement('button');
      btn.className = 'tool';
      btn.id = 'snapBtn';
      btn.type = 'button';
      btn.setAttribute('aria-label', '保存高清明信片截图');
      btn.title = '保存高清明信片截图 (P)';
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>';
      btn.addEventListener('click', capturePostcard);
      const pill = tools.querySelector('.brand-pill');
      if (pill) tools.insertBefore(btn, pill);
      else tools.appendChild(btn);
    }

    // Also add snapshot shortcut button into finale #skybar once mounted
    setTimeout(function () {
      const skybar = document.getElementById('skybar');
      if (skybar && !document.getElementById('skySnapBtn')) {
        const sBtn = document.createElement('button');
        sBtn.id = 'skySnapBtn';
        sBtn.type = 'button';
        sBtn.textContent = '留念截图';
        sBtn.addEventListener('click', capturePostcard);
        const sep = skybar.querySelector('.sk-sep');
        if (sep) skybar.insertBefore(sBtn, sep);
        else skybar.appendChild(sBtn);
      }
    }, 50);

    window.addEventListener('keydown', function (e) {
      if (e.target && e.target.closest && e.target.closest('input,textarea,[contenteditable="true"]')) return;
      if (e.code === 'KeyP' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const cover = document.getElementById('cover');
        if (cover && !cover.classList.contains('gone')) return;
        capturePostcard();
      }
    });

    return { capture: capturePostcard };
  };
})(window);
