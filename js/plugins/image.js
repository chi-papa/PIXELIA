/**
 * 画像レイヤープラグイン（D&D・色調補正・角丸・フィット・非破壊トリミング対応 / PIXELIA用）
 */
ThumbStudio.registerPlugin({
  id: 'v2-image-layer',
  name: '画像',
  objectType: 'image',
  layerIcon: '<i class="fa-regular fa-image"></i>',

  init(api) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.id = 'v2-image-picker';
    input.style.display = 'none';
    document.body.appendChild(input);

    const loadImageFile = (file) => {
      if (!file || !file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target.result;
        const img = new Image();
        img.onload = () => {
          const maxW = api.state.width * 0.85;
          const maxH = api.state.height * 0.85;
          const scale = Math.min(maxW / img.width, maxH / img.height, 1);
          const w = Math.round(img.width * scale);
          const h = Math.round(img.height * scale);
          api.addObject({
            type: 'image',
            name: file.name.replace(/\.[^.]+$/, ''),
            x: Math.round((api.state.width - w) / 2),
            y: Math.round((api.state.height - h) / 2),
            w,
            h,
            imgSrc: dataUrl,
            imgElement: img,
            radius: 0,
            brightness: 100,
            contrast: 100,
            saturation: 100,
            blur: 0,
            grayscale: 0
          });
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    };

    input.addEventListener('change', (e) => {
      if (e.target.files[0]) loadImageFile(e.target.files[0]);
      input.value = '';
    });

    const stage = document.getElementById('stage-wrap');
    stage.addEventListener('dragover', (e) => e.preventDefault());
    stage.addEventListener('drop', (e) => {
      e.preventDefault();
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        loadImageFile(e.dataTransfer.files[0]);
      }
    });

    // --- トリミング解除（元の全体サイズ・位置へ復元） ---
    api.resetImageCrop = function(obj) {
      if (!obj || !obj.crop) return;
      const old = obj.crop;
      const fullW = obj.w / Math.max(0.01, old.w);
      const fullH = obj.h / Math.max(0.01, old.h);
      obj.x = Math.round(obj.x - old.x * fullW);
      obj.y = Math.round(obj.y - old.y * fullH);
      obj.w = Math.round(fullW);
      obj.h = Math.round(fullH);
      delete obj.crop;
      api.pushHistory();
      api.updateAllUI();
    };

    // --- 非破壊トリミングモーダル ---
    api.openImageCropper = function(obj) {
      if (!obj || !obj.imgElement || !obj.imgElement.complete) return;
      const img = obj.imgElement;
      const nw = img.naturalWidth || img.width;
      const nh = img.naturalHeight || img.height;

      let crop = obj.crop
        ? { ...obj.crop }
        : { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
      let aspectRatio = null;

      const modal = document.createElement('div');
      modal.style.cssText = `
        position: fixed; inset: 0; z-index: 10000;
        background: rgba(15, 23, 42, 0.92); backdrop-filter: blur(6px);
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        padding: 20px; gap: 12px; color: var(--text-main, #fff);
      `;

      modal.innerHTML = `
        <div style="
          width: 100%; max-width: 820px; background: var(--bg-app, #1e293b);
          border: 1px solid var(--border, #334155); border-radius: 10px;
          padding: 16px; display: flex; flex-direction: column; gap: 12px;
          box-shadow: 0 20px 50px rgba(0,0,0,0.5);
        ">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong style="font-size:14px;"><i class="fa-solid fa-crop-simple"></i> 画像トリミング（ドラッグで範囲指定）</strong>
            <div style="display:flex; gap:6px; align-items:center;">
              <span style="font-size:11px; color:var(--text-muted, #94a3b8);">比率:</span>
              <button class="btn btn-sm btn-primary" data-ratio="free">自由</button>
              <button class="btn btn-sm" data-ratio="1">1:1</button>
              <button class="btn btn-sm" data-ratio="1.7777">16:9</button>
              <button class="btn btn-sm" data-ratio="1.3333">4:3</button>
            </div>
          </div>

          <div style="
            position: relative; width: 100%; height: 60vh; max-height: 520px;
            background: #0f172a; border-radius: 6px; overflow: hidden;
            display: flex; align-items: center; justify-content: center;
          ">
            <canvas id="crop-canvas" style="cursor: crosshair; max-width: 100%; max-height: 100%;"></canvas>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:11px; color:var(--text-muted, #94a3b8);">
              枠外ドラッグで新規範囲選択 / 枠内ドラッグで移動 / 四隅でサイズ調整
            </span>
            <div style="display:flex; gap:8px;">
              <button class="btn btn-sm" id="crop-cancel">キャンセル (Esc)</button>
              <button class="btn btn-sm btn-primary" id="crop-apply">トリミング適用 (Enter)</button>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      const canvas = modal.querySelector('#crop-canvas');
      const ctx = canvas.getContext('2d');

      const boxRect = canvas.parentElement.getBoundingClientRect();
      const dispScale = Math.min((boxRect.width - 24) / nw, (boxRect.height - 24) / nh, 1);
      canvas.width = Math.max(100, Math.round(nw * dispScale));
      canvas.height = Math.max(100, Math.round(nh * dispScale));

      const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

      function drawCropper() {
        const cw = canvas.width;
        const ch = canvas.height;
        ctx.clearRect(0, 0, cw, ch);
        ctx.drawImage(img, 0, 0, cw, ch);

        const rx = crop.x * cw;
        const ry = crop.y * ch;
        const rw = crop.w * cw;
        const rh = crop.h * ch;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
        ctx.fillRect(0, 0, cw, ry);
        ctx.fillRect(0, ry + rh, cw, ch - (ry + rh));
        ctx.fillRect(0, ry, rx, rh);
        ctx.fillRect(rx + rw, ry, cw - (rx + rw), rh);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rx + rw / 3, ry); ctx.lineTo(rx + rw / 3, ry + rh);
        ctx.moveTo(rx + (rw * 2) / 3, ry); ctx.lineTo(rx + (rw * 2) / 3, ry + rh);
        ctx.moveTo(rx, ry + rh / 3); ctx.lineTo(rx + rw, ry + rh / 3);
        ctx.moveTo(rx, ry + (rh * 2) / 3); ctx.lineTo(rx + rw, ry + (rh * 2) / 3);
        ctx.stroke();

        ctx.strokeStyle = '#4f8cff';
        ctx.lineWidth = 2;
        ctx.strokeRect(rx, ry, rw, rh);

        const hs = 10;
        const pts = [
          [rx, ry], [rx + rw, ry], [rx, ry + rh], [rx + rw, ry + rh]
        ];
        ctx.fillStyle = '#ffffff';
        pts.forEach(([px, py]) => {
          ctx.fillRect(px - hs / 2, py - hs / 2, hs, hs);
          ctx.strokeRect(px - hs / 2, py - hs / 2, hs, hs);
        });
      }

      let drag = null;
      const getNormPos = (e) => {
        const r = canvas.getBoundingClientRect();
        return {
          x: clamp((e.clientX - r.left) / r.width, 0, 1),
          y: clamp((e.clientY - r.top) / r.height, 0, 1)
        };
      };

      canvas.addEventListener('mousedown', (e) => {
        const p = getNormPos(e);
        const tolX = 14 / canvas.width;
        const tolY = 14 / canvas.height;

        const corners = [
          { id: 'nw', x: crop.x, y: crop.y },
          { id: 'ne', x: crop.x + crop.w, y: crop.y },
          { id: 'sw', x: crop.x, y: crop.y + crop.h },
          { id: 'se', x: crop.x + crop.w, y: crop.y + crop.h }
        ];
        for (const c of corners) {
          if (Math.abs(p.x - c.x) <= tolX && Math.abs(p.y - c.y) <= tolY) {
            drag = { mode: c.id, start: p, orig: { ...crop } };
            return;
          }
        }
        if (p.x >= crop.x && p.x <= crop.x + crop.w && p.y >= crop.y && p.y <= crop.y + crop.h) {
          drag = { mode: 'move', start: p, orig: { ...crop } };
        } else {
          drag = { mode: 'new', start: p, orig: { ...crop } };
        }
      });

      const onMove = (e) => {
        if (!drag) return;
        const p = getNormPos(e);
        const dx = p.x - drag.start.x;
        const dy = p.y - drag.start.y;
        const minSize = 0.04;

        if (drag.mode === 'move') {
          crop.x = clamp(drag.orig.x + dx, 0, 1 - drag.orig.w);
          crop.y = clamp(drag.orig.y + dy, 0, 1 - drag.orig.h);
        } else if (drag.mode === 'new') {
          let x1 = drag.start.x;
          let y1 = drag.start.y;
          let x2 = p.x;
          let y2 = p.y;
          let w = Math.abs(x2 - x1);
          let h = Math.abs(y2 - y1);
          if (aspectRatio) {
            const normRatio = aspectRatio * (nh / nw);
            h = w / normRatio;
          }
          const nx = x2 >= x1 ? x1 : x1 - w;
          const ny = y2 >= y1 ? y1 : y1 - h;
          crop.x = clamp(nx, 0, 1 - minSize);
          crop.y = clamp(ny, 0, 1 - minSize);
          crop.w = clamp(w, minSize, 1 - crop.x);
          crop.h = clamp(h, minSize, 1 - crop.y);
        } else {
          let { x, y, w, h } = drag.orig;
          if (drag.mode.includes('e')) w = clamp(drag.orig.w + dx, minSize, 1 - x);
          if (drag.mode.includes('s')) h = clamp(drag.orig.h + dy, minSize, 1 - y);
          if (drag.mode.includes('w')) {
            const nx = clamp(drag.orig.x + dx, 0, drag.orig.x + drag.orig.w - minSize);
            w = drag.orig.x + drag.orig.w - nx;
            x = nx;
          }
          if (drag.mode.includes('n')) {
            const ny = clamp(drag.orig.y + dy, 0, drag.orig.y + drag.orig.h - minSize);
            h = drag.orig.y + drag.orig.h - ny;
            y = ny;
          }
          if (aspectRatio) {
            const normRatio = aspectRatio * (nh / nw);
            h = clamp(w / normRatio, minSize, 1 - y);
            w = h * normRatio;
          }
          crop = { x, y, w, h };
        }
        drawCropper();
      };

      const onUp = () => { drag = null; };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);

      modal.querySelectorAll('[data-ratio]').forEach(btn => {
        btn.onclick = () => {
          modal.querySelectorAll('[data-ratio]').forEach(b => b.classList.remove('btn-primary'));
          btn.classList.add('btn-primary');
          const val = btn.dataset.ratio;
          aspectRatio = val === 'free' ? null : Number(val);
          if (aspectRatio) {
            const normRatio = aspectRatio * (nh / nw);
            let newW = crop.w;
            let newH = newW / normRatio;
            if (crop.y + newH > 1) {
              newH = 1 - crop.y;
              newW = newH * normRatio;
            }
            crop.w = clamp(newW, 0.05, 1 - crop.x);
            crop.h = clamp(newH, 0.05, 1 - crop.y);
            drawCropper();
          }
        };
      });

      const cleanup = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        window.removeEventListener('keydown', onKey);
        modal.remove();
      };

      const applyCrop = () => {
        const old = obj.crop || { x: 0, y: 0, w: 1, h: 1 };
        const fullW = obj.w / Math.max(0.01, old.w);
        const fullH = obj.h / Math.max(0.01, old.h);
        const fullX = obj.x - old.x * fullW;
        const fullY = obj.y - old.y * fullH;

        obj.x = Math.round(fullX + crop.x * fullW);
        obj.y = Math.round(fullY + crop.y * fullH);
        obj.w = Math.max(10, Math.round(crop.w * fullW));
        obj.h = Math.max(10, Math.round(crop.h * fullH));
        obj.crop = { ...crop };

        cleanup();
        api.pushHistory();
        api.updateAllUI();
      };

      const onKey = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); cleanup(); }
        if (e.key === 'Enter') { e.preventDefault(); applyCrop(); }
      };
      window.addEventListener('keydown', onKey);

      modal.querySelector('#crop-cancel').onclick = cleanup;
      modal.querySelector('#crop-apply').onclick = applyCrop;

      drawCropper();
    };
  },

  toolButton: {
    icon: '<i class="fa-regular fa-image"></i>',
    label: '画像',
    title: '画像を配置（画面へドラッグ＆ドロップも可）',
    onClick() {
      document.getElementById('v2-image-picker').click();
    }
  },

  renderObject(ctx, obj, api) {
    if (!obj.imgElement && obj.imgSrc) {
      const img = new Image();
      img.onload = () => api.render();
      img.src = obj.imgSrc;
      obj.imgElement = img;
      return;
    }
    if (!obj.imgElement || !obj.imgElement.complete) return;

    ctx.save();

    // 色調補正・基本写真調整フィルター
    const b = obj.brightness ?? 100;
    const c = obj.contrast ?? 100;
    const s = obj.saturation ?? 100;
    const bl = obj.blur ?? 0;
    const g = obj.grayscale ?? 0;

    const filters = [];
    if (b !== 100) filters.push(`brightness(${b}%)`);
    if (c !== 100) filters.push(`contrast(${c}%)`);
    if (s !== 100) filters.push(`saturate(${s}%)`);
    if (bl > 0) filters.push(`blur(${bl}px)`);
    if (g > 0) filters.push(`grayscale(${g}%)`);
    if (filters.length) ctx.filter = filters.join(' ');

    const r = obj.radius || 0;
    if (r > 0) {
      ctx.beginPath();
      ctx.roundRect(obj.x, obj.y, obj.w, obj.h, r);
      ctx.clip();
    }

    if (obj.crop) {
      const nw = obj.imgElement.naturalWidth || obj.imgElement.width;
      const nh = obj.imgElement.naturalHeight || obj.imgElement.height;
      const sx = obj.crop.x * nw;
      const sy = obj.crop.y * nh;
      const sw = obj.crop.w * nw;
      const sh = obj.crop.h * nh;
      ctx.drawImage(obj.imgElement, sx, sy, sw, sh, obj.x, obj.y, obj.w, obj.h);
    } else {
      ctx.drawImage(obj.imgElement, obj.x, obj.y, obj.w, obj.h);
    }

    ctx.restore();
  },

  renderContextBar(bar, obj, api) {
    bar.innerHTML = `
      <div class="ctx-group">
        <span class="ctx-label">画像</span>
        <button class="btn btn-sm" id="ctx-img-crop"><i class="fa-solid fa-crop-simple"></i> トリミング</button>
        ${obj.crop ? `<button class="btn btn-sm" id="ctx-img-uncrop" title="トリミングを元に戻す">解除</button>` : ''}
        <button class="btn btn-sm" id="ctx-img-fit">アートボードに合わせる</button>
      </div>
      <div class="ctx-group">
        <span class="ctx-label">角丸</span>
        <input type="number" id="ctx-img-rad" min="0" max="500" value="${obj.radius || 0}" style="width:62px;">
      </div>
    `;
    bar.querySelector('#ctx-img-crop').onclick = () => api.openImageCropper(obj);
    bar.querySelector('#ctx-img-uncrop')?.addEventListener('click', () => api.resetImageCrop(obj));
    bar.querySelector('#ctx-img-fit').onclick = () => {
      obj.x = 0; obj.y = 0; obj.w = api.state.width; obj.h = api.state.height; obj.rotation = 0;
      api.pushHistory(); api.updateAllUI();
    };
    const rad = bar.querySelector('#ctx-img-rad');
    rad.addEventListener('input', () => { obj.radius = Number(rad.value); api.render(); });
    rad.addEventListener('change', () => { api.pushHistory(); api.renderProperties(); });
  },

  renderProperties(container, obj, api) {
    const b = obj.brightness ?? 100;
    const c = obj.contrast ?? 100;
    const s = obj.saturation ?? 100;
    const bl = obj.blur ?? 0;
    const g = obj.grayscale ?? 0;

    container.innerHTML = `
      <div class="field-row">
        <button class="btn btn-sm btn-primary" id="img-crop-btn" style="flex:1;">
          <i class="fa-solid fa-crop-simple"></i> トリミング
        </button>
        ${obj.crop ? `<button class="btn btn-sm" id="img-uncrop-btn">解除</button>` : ''}
      </div>
      <div class="field">
        <label>角丸 (${obj.radius || 0}px)</label>
        <input type="range" id="img-rad" min="0" max="300" value="${obj.radius || 0}">
      </div>
      <button class="btn" id="img-fit-btn">アートボードいっぱいに合わせる</button>

      <div style="border-top:1px solid var(--border); padding-top:8px; display:flex; flex-direction:column; gap:6px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <label style="font-size:11px; color:var(--text-muted); font-weight:600;">写真調整</label>
          <button type="button" class="btn btn-sm" id="img-adj-reset" style="font-size:10px; padding:2px 6px;">リセット</button>
        </div>
        <div class="field">
          <label>明るさ (<span>${b}</span>%)</label>
          <input type="range" id="img-br" min="20" max="200" value="${b}">
        </div>
        <div class="field">
          <label>コントラスト (<span>${c}</span>%)</label>
          <input type="range" id="img-ct" min="20" max="200" value="${c}">
        </div>
        <div class="field">
          <label>彩度 (<span>${s}</span>%)</label>
          <input type="range" id="img-st" min="0" max="200" value="${s}">
        </div>
        <div class="field">
          <label>ぼかし (<span>${bl}</span>px)</label>
          <input type="range" id="img-bl" min="0" max="30" step="0.5" value="${bl}">
        </div>
        <div class="field">
          <label>モノクロ (<span>${g}</span>%)</label>
          <input type="range" id="img-gr" min="0" max="100" value="${g}">
        </div>
      </div>
    `;

    container.querySelector('#img-crop-btn').onclick = () => api.openImageCropper(obj);
    container.querySelector('#img-uncrop-btn')?.addEventListener('click', () => api.resetImageCrop(obj));

    const rad = container.querySelector('#img-rad');
    rad.addEventListener('input', () => {
      obj.radius = Number(rad.value);
      rad.previousElementSibling.textContent = `角丸 (${obj.radius}px)`;
      api.render();
    });
    rad.addEventListener('change', () => { api.pushHistory(); api.renderContextBar(); });

    container.querySelector('#img-fit-btn').onclick = () => {
      obj.x = 0; obj.y = 0; obj.w = api.state.width; obj.h = api.state.height; obj.rotation = 0;
      api.pushHistory(); api.updateAllUI();
    };

    const bindRange = (id, key) => {
      const el = container.querySelector('#' + id);
      if (!el) return;
      const valSpan = el.previousElementSibling.querySelector('span');
      el.addEventListener('input', () => {
        obj[key] = Number(el.value);
        if (valSpan) valSpan.textContent = obj[key];
        api.render();
      });
      el.addEventListener('change', () => api.pushHistory());
    };
    bindRange('img-br', 'brightness');
    bindRange('img-ct', 'contrast');
    bindRange('img-st', 'saturation');
    bindRange('img-bl', 'blur');
    bindRange('img-gr', 'grayscale');

    container.querySelector('#img-adj-reset').onclick = () => {
      obj.brightness = 100;
      obj.contrast = 100;
      obj.saturation = 100;
      obj.blur = 0;
      obj.grayscale = 0;
      api.pushHistory();
      api.updateAllUI();
    };
  }
});
