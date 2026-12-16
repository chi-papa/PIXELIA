/**
 * キャンバス設定＆三分割グリッド・セーフエリアプラグイン
 * - デフォルト正方形 (500×500) プリセット対応
 * - アートボード幅・高さの縦横比ロック機能
 * - 外部からのサイズ変更（写真フィット・アートボード切替）との自動UI同期
 */
ThumbStudio.registerPlugin({
  id: 'v2-canvas-tab',
  name: 'キャンバス',

  renderOverlay(ctx, api) {
    if (!api.state.showGrid) return;
    const W = api.state.width;
    const H = api.state.height;
    ctx.strokeStyle = 'rgba(79, 140, 255, 0.55)';
    ctx.lineWidth = 1 / api.state.zoom;
    ctx.setLineDash([6 / api.state.zoom, 4 / api.state.zoom]);

    ctx.beginPath();
    ctx.moveTo(W / 3, 0); ctx.lineTo(W / 3, H);
    ctx.moveTo((W * 2) / 3, 0); ctx.lineTo((W * 2) / 3, H);
    ctx.moveTo(0, H / 3); ctx.lineTo(W, H / 3);
    ctx.moveTo(0, (H * 2) / 3); ctx.lineTo(W, (H * 2) / 3);
    ctx.stroke();

    const mX = W * 0.05;
    const mY = H * 0.05;
    ctx.strokeStyle = 'rgba(255, 200, 80, 0.45)';
    ctx.strokeRect(mX, mY, W - mX * 2, H - mY * 2);
  },

  tab: {
    id: 'canvas',
    label: 'キャンバス',
    mount(container, api) {
      const initW = api.state.width || 1000;
      const initH = api.state.height || 1000;
      const initKey = `${initW}x${initH}`;

      let aspectLocked = true;
      let baseRatio = initW / Math.max(1, initH);

      container.innerHTML = `
        <div class="field">
          <label>サイズプリセット</label>
          <select id="cv-preset">
            <option value="500x500" ${initKey === '500x500' ? 'selected' : ''}>デフォルト正方形 500 × 500</option>
            <option value="1000x1000" ${initKey === '1000x1000' ? 'selected' : ''}>EC正方形 1000 × 1000</option>
            <option value="1200x1200" ${initKey === '1200x1200' ? 'selected' : ''}>EC高解像度 1200 × 1200</option>
            <option value="1280x720" ${initKey === '1280x720' ? 'selected' : ''}>YouTube 1280 × 720</option>
            <option value="1200x628" ${initKey === '1200x628' ? 'selected' : ''}>横長バナー 1200 × 628</option>
            <option value="800x800" ${initKey === '800x800' ? 'selected' : ''}>正方形 800 × 800</option>
          </select>
        </div>
        <div style="display:grid; grid-template-columns: 1fr auto 1fr; gap:6px; align-items:end;">
          <div class="field"><label>幅 (px)</label><input type="number" id="cv-w" min="50" value="${initW}"></div>
          <button type="button" class="btn btn-sm btn-primary" id="cv-lock-ratio" title="縦横比をロック（ON/OFF）" style="height:26px; padding:0 7px;">
            <i class="fa-solid fa-link"></i>
          </button>
          <div class="field"><label>高さ (px)</label><input type="number" id="cv-h" min="50" value="${initH}"></div>
        </div>
        <button class="btn" id="cv-apply">カスタムサイズを適用</button>
        <div class="field-row" style="border-top:1px solid var(--border); padding-top:8px;">
          <div class="field"><label>背景色</label><input type="color" id="cv-bg" value="${api.state.bgColor && api.state.bgColor !== 'transparent' ? api.state.bgColor : '#ffffff'}"></div>
          <div class="field"><label>透過背景</label><button class="btn" id="cv-trans" style="height:26px;">透過にする</button></div>
        </div>
        <div class="field" style="border-top:1px solid var(--border); padding-top:8px;">
          <label>ガイド表示（書き出しには含まれません）</label>
          <button class="btn" id="cv-grid">三分割グリッド＆セーフエリア：OFF</button>
        </div>
      `;

      const preset = container.querySelector('#cv-preset');
      const wEl = container.querySelector('#cv-w');
      const hEl = container.querySelector('#cv-h');
      const lockBtn = container.querySelector('#cv-lock-ratio');
      const bgEl = container.querySelector('#cv-bg');
      const transEl = container.querySelector('#cv-trans');
      const gridEl = container.querySelector('#cv-grid');

      function updateLockUI() {
        lockBtn.classList.toggle('btn-primary', aspectLocked);
        lockBtn.innerHTML = aspectLocked
          ? '<i class="fa-solid fa-link"></i>'
          : '<i class="fa-solid fa-link-slash"></i>';
        lockBtn.title = aspectLocked ? '縦横比ロック：ON（クリックで解除）' : '縦横比ロック：OFF（クリックで固定）';
      }

      function applyCustomSize() {
        const w = Math.max(50, Math.round(Number(wEl.value) || 500));
        const h = Math.max(50, Math.round(Number(hEl.value) || 500));
        wEl.value = w;
        hEl.value = h;
        baseRatio = w / Math.max(1, h);
        api.setArtboard(w, h);
      }

      lockBtn.onclick = () => {
        aspectLocked = !aspectLocked;
        if (aspectLocked) {
          const curW = Math.max(1, Number(wEl.value) || api.state.width || 500);
          const curH = Math.max(1, Number(hEl.value) || api.state.height || 500);
          baseRatio = curW / curH;
        }
        updateLockUI();
      };

      wEl.addEventListener('input', () => {
        if (!aspectLocked) return;
        const w = Number(wEl.value);
        if (w > 0) {
          hEl.value = Math.max(1, Math.round(w / baseRatio));
        }
      });

      hEl.addEventListener('input', () => {
        if (!aspectLocked) return;
        const h = Number(hEl.value);
        if (h > 0) {
          wEl.value = Math.max(1, Math.round(h * baseRatio));
        }
      });

      [wEl, hEl].forEach(el => {
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            applyCustomSize();
          }
        });
      });

      preset.addEventListener('change', () => {
        const [w, h] = preset.value.split('x').map(Number);
        wEl.value = w;
        hEl.value = h;
        baseRatio = w / Math.max(1, h);
        api.setArtboard(w, h);
      });

      container.querySelector('#cv-apply').onclick = applyCustomSize;

      bgEl.addEventListener('input', () => api.setArtboard(null, null, bgEl.value));

      transEl.onclick = () => {
        const isTrans = api.state.bgColor === 'transparent';
        api.setArtboard(null, null, isTrans ? bgEl.value : 'transparent');
        transEl.textContent = isTrans ? '透過にする' : '透過解除';
      };

      gridEl.onclick = () => {
        api.state.showGrid = !api.state.showGrid;
        gridEl.textContent = `三分割グリッド＆セーフエリア：${api.state.showGrid ? 'ON' : 'OFF'}`;
        api.render();
      };

      // 外部（写真フィット・アートボード切替・Undo/Redo）からのUI同期用API
      api.syncCanvasUI = () => {
        const w = api.state.width || 500;
        const h = api.state.height || 500;
        const isEditingSize = document.activeElement === wEl || document.activeElement === hEl;
        if (!isEditingSize) {
          wEl.value = w;
          hEl.value = h;
          baseRatio = w / Math.max(1, h);
        }
        const key = `${w}x${h}`;
        if ([...preset.options].some(o => o.value === key)) {
          preset.value = key;
        }
        if (api.state.bgColor === 'transparent') {
          transEl.textContent = '透過解除';
        } else {
          if (api.state.bgColor) bgEl.value = api.state.bgColor;
          transEl.textContent = '透過にする';
        }
      };

      updateLockUI();
    }
  }
});
