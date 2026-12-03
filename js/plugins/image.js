/**
 * 画像レイヤープラグイン（D&D・色調補正・角丸・フィット・非破壊トリミング・手動消しゴム透過対応 / PIXELIA用）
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

    // --- トリミング解除 ---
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
        const pts = [[rx, ry], [rx + rw, ry], [rx, ry + rh], [rx + rw, ry + rh]];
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
          let x1 = drag.start.x, y1 = drag.start.y, x2 = p.x, y2 = p.y;
          let w = Math.abs(x2 - x1), h = Math.abs(y2 - y1);
          if (aspectRatio) {
            const normRatio = aspectRatio * (nh / nw);
            h = w / normRatio;
          }
          crop.x = clamp(x2 >= x1 ? x1 : x1 - w, 0, 1 - minSize);
          crop.y = clamp(y2 >= y1 ? y1 : y1 - h, 0, 1 - minSize);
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
            if (crop.y + newH > 1) { newH = 1 - crop.y; newW = newH * normRatio; }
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

    // --- 手動消しゴム（部分完全透過）モーダル ---
    api.openImageEraser = function(obj) {
      if (!obj || !obj.imgElement || !obj.imgElement.complete) return;
      const img = obj.imgElement;
      const nw = img.naturalWidth || img.width;
      const nh = img.naturalHeight || img.height;

      // 元解像度（最大2000pxに抑えて軽快に動作）で作業用キャンバスを作成
      const maxDim = 2000;
      const workScale = Math.min(1, maxDim / Math.max(nw, nh));
      const workW = Math.max(1, Math.round(nw * workScale));
      const workH = Math.max(1, Math.round(nh * workScale));

      const modal = document.createElement('div');
      modal.style.cssText = `
        position: fixed; inset: 0; z-index: 10000;
        background: rgba(15, 23, 42, 0.94); backdrop-filter: blur(6px);
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        padding: 20px; gap: 12px; color: var(--text-main, #fff);
      `;

      modal.innerHTML = `
        <div style="
          width: 100%; max-width: 880px; background: var(--bg-app, #1e293b);
          border: 1px solid var(--border, #334155); border-radius: 10px;
          padding: 16px; display: flex; flex-direction: column; gap: 12px;
          box-shadow: 0 20px 50px rgba(0,0,0,0.5);
        ">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <strong style="font-size:14px;"><i class="fa-solid fa-eraser"></i> 消しゴム（なぞった部分を完全透過）</strong>
            <div style="display:flex; align-items:center; gap:12px; font-size:12px;">
              <label style="display:flex; align-items:center; gap:6px;">
                太さ: <input type="range" id="er-size" min="4" max="160" value="36" style="width:90px;">
                <span id="er-size-val" style="min-width:34px;">36px</span>
              </label>
              <label style="display:flex; align-items:center; gap:6px;">
                ぼかし: <input type="range" id="er-blur" min="0" max="30" value="0" style="width:70px;">
                <span id="er-blur-val" style="min-width:28px;">0px</span>
              </label>
              <button class="btn btn-sm" id="er-undo" title="1手戻す (Ctrl+Z)"><i class="fa-solid fa-rotate-left"></i> 戻す</button>
            </div>
          </div>

          <div style="
            position: relative; width: 100%; height: 64vh; max-height: 560px;
            border-radius: 6px; overflow: hidden;
            display: flex; align-items: center; justify-content: center;
            background-color: #1e293b;
            background-image:
              linear-gradient(45deg, #334155 25%, transparent 25%),
              linear-gradient(-45deg, #334155 25%, transparent 25%),
              linear-gradient(45deg, transparent 75%, #334155 75%),
              linear-gradient(-45deg, transparent 75%, #334155 75%);
            background-size: 16px 16px;
            background-position: 0 0, 0 8px, 8px -8px, -8px 0px;
          ">
            <canvas id="eraser-canvas" style="cursor: crosshair; max-width: 100%; max-height: 100%; display:block;"></canvas>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:11px; color:var(--text-muted, #94a3b8);">
              ドラッグで背景や不要部分を透過 / Ctrl+Zで1手戻せます（適用時にPNG透過画像として保存）
            </span>
            <div style="display:flex; gap:8px;">
              <button class="btn btn-sm" id="er-cancel">キャンセル (Esc)</button>
              <button class="btn btn-sm btn-primary" id="er-apply">透過を適用 (Enter)</button>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      const canvas = modal.querySelector('#eraser-canvas');
      canvas.width = workW;
      canvas.height = workH;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, workW, workH);

      const historyStack = [ctx.getImageData(0, 0, workW, workH)];
      let brushSize = 36;
      let brushBlur = 0;
      let drawing = false;
      let lastPt = null;

      const sizeEl = modal.querySelector('#er-size');
      const sizeVal = modal.querySelector('#er-size-val');
      const blurEl = modal.querySelector('#er-blur');
      const blurVal = modal.querySelector('#er-blur-val');

      sizeEl.addEventListener('input', () => {
        brushSize = Number(sizeEl.value);
        sizeVal.textContent = brushSize + 'px';
      });
      blurEl.addEventListener('input', () => {
        brushBlur = Number(blurEl.value);
        blurVal.textContent = brushBlur + 'px';
      });

      const getCanvasPt = (e) => {
        const r = canvas.getBoundingClientRect();
        return {
          x: ((e.clientX - r.left) / r.width) * workW,
          y: ((e.clientY - r.top) / r.height) * workH,
          scaleRatio: workW / r.width
        };
      };

      const eraseSegment = (p1, p2, scaleRatio) => {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = brushSize * scaleRatio;
        if (brushBlur > 0) {
          ctx.shadowColor = '#000';
          ctx.shadowBlur = brushBlur * scaleRatio;
        }
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.restore();
      };

      canvas.addEventListener('mousedown', (e) => {
        drawing = true;
        const pt = getCanvasPt(e);
        lastPt = pt;
        eraseSegment(pt, { x: pt.x + 0.1, y: pt.y + 0.1 }, pt.scaleRatio);
      });

      const onMove = (e) => {
        if (!drawing || !lastPt) return;
        const pt = getCanvasPt(e);
        eraseSegment(lastPt, pt, pt.scaleRatio);
        lastPt = pt;
      };

      const onUp = () => {
        if (!drawing) return;
        drawing = false;
        lastPt = null;
        historyStack.push(ctx.getImageData(0, 0, workW, workH));
        if (historyStack.length > 20) historyStack.shift();
      };

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);

      const undoStroke = () => {
        if (historyStack.length <= 1) return;
        historyStack.pop();
        ctx.putImageData(historyStack[historyStack.length - 1], 0, 0);
      };
      modal.querySelector('#er-undo').onclick = undoStroke;

      const cleanup = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        window.removeEventListener('keydown', onKey);
        modal.remove();
      };

      const applyErase = () => {
        const pngDataUrl = canvas.toDataURL('image/png');
        const nextImg = new Image();
        nextImg.onload = () => {
          obj.imgSrc = pngDataUrl;
          obj.imgElement = nextImg;
          cleanup();
          api.pushHistory();
          api.updateAllUI();
        };
        nextImg.src = pngDataUrl;
      };

      const onKey = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); cleanup(); }
        if (e.key === 'Enter') { e.preventDefault(); applyErase(); }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          undoStroke();
        }
      };
      window.addEventListener('keydown', onKey);

      modal.querySelector('#er-cancel').onclick = cleanup;
      modal.querySelector('#er-apply').onclick = applyErase;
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
        <button class="btn btn-sm" id="ctx-img-erase" title="消しゴムで部分的に完全透過にする"><i class="fa-solid fa-eraser"></i> 消しゴム</button>
        <button class="btn btn-sm" id="ctx-img-fit">アートボードに合わせる</button>
      </div>
      <div class="ctx-group">
        <span class="ctx-label">角丸</span>
        <input type="number" id="ctx-img-rad" min="0" max="500" value="${obj.radius || 0}" style="width:62px;">
      </div>
    `;
    bar.querySelector('#ctx-img-crop').onclick = () => api.openImageCropper(obj);
    bar.querySelector('#ctx-img-uncrop')?.addEventListener('click', () => api.resetImageCrop(obj));
    bar.querySelector('#ctx-img-erase').onclick = () => api.openImageEraser(obj);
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
      <button class="btn btn-sm" id="img-erase-btn" style="width:100%;">
        <i class="fa-solid fa-eraser"></i> 消しゴム（部分透過）
      </button>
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
    container.querySelector('#img-erase-btn').onclick = () => api.openImageEraser(obj);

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
