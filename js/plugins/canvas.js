/**
 * キャンバス設定＆ガイド（三分割・方眼グリッド・定規ルーラー）プラグイン
 * - デフォルト正方形 (500×500) プリセット対応
 * - アートボード幅・高さの縦横比ロック機能
 * - 三分割グリッド＆セーフエリア / 方眼グリッド（間隔可変）
 * - ズーム・パン・カーソル連動の定規（ルーラー）表示
 * - 下部ステータスバー常駐のワンクリック切替トグルボタン
 */
ThumbStudio.registerPlugin({
  id: 'v2-canvas-tab',
  name: 'キャンバス',

  init(api) {
    if (api.state.showSquareGrid === undefined) api.state.showSquareGrid = false;
    if (api.state.gridSize === undefined) api.state.gridSize = 50;
    if (api.state.showRuler === undefined) api.state.showRuler = true;

    const stageWrap = document.getElementById('stage-wrap');
    const vpCanvas = document.getElementById('viewport');
    if (!stageWrap || !vpCanvas) return;

    if (getComputedStyle(stageWrap).position === 'static') {
      stageWrap.style.position = 'relative';
    }

    // 定規（ルーラー）専用の軽量オーバーレイCanvas
    let rulerCanvas = document.getElementById('pixelia-ruler-overlay');
    if (!rulerCanvas) {
      rulerCanvas = document.createElement('canvas');
      rulerCanvas.id = 'pixelia-ruler-overlay';
      rulerCanvas.style.cssText = `
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 350;
        display: block;
      `;
      stageWrap.appendChild(rulerCanvas);
    }

    const rCtx = rulerCanvas.getContext('2d');
    const RULER_SIZE = 22;
    let mousePos = null;

    function pickRulerStep(zoom) {
      const candidates = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000];
      const minPx = 56;
      for (const step of candidates) {
        if (step * zoom >= minPx) return step;
      }
      return 5000;
    }

    function drawRulers() {
      const cw = stageWrap.clientWidth || vpCanvas.width || 0;
      const ch = stageWrap.clientHeight || vpCanvas.height || 0;
      if (cw <= 0 || ch <= 0) return;

      if (rulerCanvas.width !== cw || rulerCanvas.height !== ch) {
        rulerCanvas.width = cw;
        rulerCanvas.height = ch;
      }

      rCtx.clearRect(0, 0, cw, ch);
      if (!api.state.showRuler) return;

      const zoom = api.state.zoom || 1;
      const panX = api.state.panX || 0;
      const panY = api.state.panY || 0;
      const W = api.state.width || 0;
      const H = api.state.height || 0;

      const bgColor = '#1e2128';
      const activeBg = '#2a303d';
      const borderColor = '#343a46';
      const tickMajorColor = '#94a3b8';
      const tickMinorColor = '#525c70';
      const textColor = '#cbd5e1';

      rCtx.save();

      // 上ルーラー背景
      rCtx.fillStyle = bgColor;
      rCtx.fillRect(RULER_SIZE, 0, cw - RULER_SIZE, RULER_SIZE);

      const abLeft = Math.max(RULER_SIZE, panX);
      const abRight = Math.min(cw, panX + W * zoom);
      if (abRight > abLeft) {
        rCtx.fillStyle = activeBg;
        rCtx.fillRect(abLeft, 0, abRight - abLeft, RULER_SIZE);
      }

      // 左ルーラー背景
      rCtx.fillStyle = bgColor;
      rCtx.fillRect(0, RULER_SIZE, RULER_SIZE, ch - RULER_SIZE);

      const abTop = Math.max(RULER_SIZE, panY);
      const abBottom = Math.min(ch, panY + H * zoom);
      if (abBottom > abTop) {
        rCtx.fillStyle = activeBg;
        rCtx.fillRect(0, abTop, RULER_SIZE, abBottom - abTop);
      }

      const majorStep = pickRulerStep(zoom);
      const minorStep = majorStep / 5;

      rCtx.font = '10px system-ui, -apple-system, sans-serif';
      rCtx.lineWidth = 1;

      // 水平目盛り
      rCtx.save();
      rCtx.beginPath();
      rCtx.rect(RULER_SIZE, 0, cw - RULER_SIZE, RULER_SIZE);
      rCtx.clip();

      const startWX = Math.floor(((RULER_SIZE - panX) / zoom) / minorStep) * minorStep;
      const endWX = Math.ceil(((cw - panX) / zoom) / minorStep) * minorStep;

      for (let wx = startWX; wx <= endWX; wx += minorStep) {
        const sx = Math.round(panX + wx * zoom) + 0.5;
        if (sx < RULER_SIZE || sx > cw) continue;
        const isMajor = Math.abs(Math.round(wx / majorStep) * majorStep - wx) < 0.001;
        rCtx.strokeStyle = isMajor ? tickMajorColor : tickMinorColor;
        rCtx.beginPath();
        rCtx.moveTo(sx, isMajor ? 5 : 14);
        rCtx.lineTo(sx, RULER_SIZE);
        rCtx.stroke();

        if (isMajor) {
          rCtx.fillStyle = textColor;
          rCtx.textAlign = 'left';
          rCtx.textBaseline = 'top';
          rCtx.fillText(String(Math.round(wx)), sx + 3, 2);
        }
      }

      if (mousePos && mousePos.x >= RULER_SIZE && mousePos.x <= cw) {
        const mx = Math.round(mousePos.x) + 0.5;
        rCtx.strokeStyle = '#4f8cff';
        rCtx.beginPath();
        rCtx.moveTo(mx, 0);
        rCtx.lineTo(mx, RULER_SIZE);
        rCtx.stroke();
      }
      rCtx.restore();

      // 垂直目盛り
      rCtx.save();
      rCtx.beginPath();
      rCtx.rect(0, RULER_SIZE, RULER_SIZE, ch - RULER_SIZE);
      rCtx.clip();

      const startWY = Math.floor(((RULER_SIZE - panY) / zoom) / minorStep) * minorStep;
      const endWY = Math.ceil(((ch - panY) / zoom) / minorStep) * minorStep;

      for (let wy = startWY; wy <= endWY; wy += minorStep) {
        const sy = Math.round(panY + wy * zoom) + 0.5;
        if (sy < RULER_SIZE || sy > ch) continue;
        const isMajor = Math.abs(Math.round(wy / majorStep) * majorStep - wy) < 0.001;
        rCtx.strokeStyle = isMajor ? tickMajorColor : tickMinorColor;
        rCtx.beginPath();
        rCtx.moveTo(isMajor ? 5 : 14, sy);
        rCtx.lineTo(RULER_SIZE, sy);
        rCtx.stroke();

        if (isMajor) {
          rCtx.save();
          rCtx.translate(2, sy + 3);
          rCtx.rotate(Math.PI / 2);
          rCtx.fillStyle = textColor;
          rCtx.textAlign = 'left';
          rCtx.textBaseline = 'bottom';
          rCtx.fillText(String(Math.round(wy)), 0, 0);
          rCtx.restore();
        }
      }

      if (mousePos && mousePos.y >= RULER_SIZE && mousePos.y <= ch) {
        const my = Math.round(mousePos.y) + 0.5;
        rCtx.strokeStyle = '#4f8cff';
        rCtx.beginPath();
        rCtx.moveTo(0, my);
        rCtx.lineTo(RULER_SIZE, my);
        rCtx.stroke();
      }
      rCtx.restore();

      // 境界線と左上コーナー
      rCtx.strokeStyle = borderColor;
      rCtx.beginPath();
      rCtx.moveTo(0, RULER_SIZE + 0.5);
      rCtx.lineTo(cw, RULER_SIZE + 0.5);
      rCtx.moveTo(RULER_SIZE + 0.5, 0);
      rCtx.lineTo(RULER_SIZE + 0.5, ch);
      rCtx.stroke();

      rCtx.fillStyle = bgColor;
      rCtx.fillRect(0, 0, RULER_SIZE, RULER_SIZE);
      rCtx.fillStyle = '#94a3b8';
      rCtx.font = '9px system-ui, -apple-system, sans-serif';
      rCtx.textAlign = 'center';
      rCtx.textBaseline = 'middle';
      rCtx.fillText('px', RULER_SIZE / 2, RULER_SIZE / 2);

      rCtx.restore();
    }

    stageWrap.addEventListener('mousemove', (e) => {
      if (!api.state.showRuler) return;
      const rect = vpCanvas.getBoundingClientRect();
      mousePos = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      drawRulers();
    });

    stageWrap.addEventListener('mouseleave', () => {
      mousePos = null;
      if (api.state.showRuler) drawRulers();
    });

    window.addEventListener('resize', drawRulers);
    api._drawRulers = drawRulers;

    // --- 下部ステータスバーに常駐トグルボタン（方眼・三分割・定規）を追加 ---
    const statusBar = document.querySelector('.status-bar');
    if (statusBar && !document.getElementById('pixelia-quick-guides')) {
      const wrap = document.createElement('div');
      wrap.id = 'pixelia-quick-guides';
      wrap.className = 'status-group';
      wrap.style.cssText = 'gap:4px;';
      wrap.innerHTML = `
        <button type="button" class="btn btn-sm" id="q-toggle-sqgrid" title="方眼グリッド ON/OFF" style="height:20px; padding:0 7px; font-size:10px;">
          <i class="fa-solid fa-border-all"></i> 方眼
        </button>
        <button type="button" class="btn btn-sm" id="q-toggle-thirds" title="三分割グリッド＆セーフエリア ON/OFF" style="height:20px; padding:0 7px; font-size:10px;">
          <i class="fa-solid fa-table-cells"></i> 三分割
        </button>
        <button type="button" class="btn btn-sm" id="q-toggle-ruler" title="定規（ルーラー） ON/OFF" style="height:20px; padding:0 7px; font-size:10px;">
          <i class="fa-solid fa-ruler-combined"></i> 定規
        </button>
      `;
      statusBar.appendChild(wrap);

      const qSq = wrap.querySelector('#q-toggle-sqgrid');
      const qTh = wrap.querySelector('#q-toggle-thirds');
      const qRu = wrap.querySelector('#q-toggle-ruler');

      api._syncQuickGuideBtns = () => {
        qSq.classList.toggle('btn-primary', !!api.state.showSquareGrid);
        qTh.classList.toggle('btn-primary', !!api.state.showGrid);
        qRu.classList.toggle('btn-primary', !!api.state.showRuler);
      };

      qSq.onclick = () => {
        api.state.showSquareGrid = !api.state.showSquareGrid;
        if (api.syncCanvasUI) api.syncCanvasUI();
        api._syncQuickGuideBtns();
        api.render();
      };
      qTh.onclick = () => {
        api.state.showGrid = !api.state.showGrid;
        if (api.syncCanvasUI) api.syncCanvasUI();
        api._syncQuickGuideBtns();
        api.render();
      };
      qRu.onclick = () => {
        api.state.showRuler = !api.state.showRuler;
        if (api.syncCanvasUI) api.syncCanvasUI();
        api._syncQuickGuideBtns();
        api.render();
      };

      api._syncQuickGuideBtns();
    }
  },

  renderOverlay(ctx, api) {
    const W = api.state.width;
    const H = api.state.height;
    const zoom = api.state.zoom || 1;

    // 1. 方眼グリッド描画
    if (api.state.showSquareGrid) {
      let step = Math.max(5, Number(api.state.gridSize) || 50);
      while (step * zoom < 6 && step < 2000) {
        step *= 2;
      }

      ctx.save();
      ctx.lineWidth = 1 / zoom;
      ctx.setLineDash([]);

      // 細線
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.24)';
      ctx.beginPath();
      for (let i = 1; i * step < W; i++) {
        if (i % 5 === 0) continue;
        const x = i * step;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
      }
      for (let j = 1; j * step < H; j++) {
        if (j % 5 === 0) continue;
        const y = j * step;
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
      }
      ctx.stroke();

      // 主線（5マスごと）
      ctx.strokeStyle = 'rgba(79, 140, 255, 0.42)';
      ctx.beginPath();
      for (let i = 5; i * step < W; i += 5) {
        const x = i * step;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
      }
      for (let j = 5; j * step < H; j += 5) {
        const y = j * step;
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 2. 三分割グリッド＆セーフエリア
    if (api.state.showGrid) {
      ctx.save();
      ctx.strokeStyle = 'rgba(79, 140, 255, 0.55)';
      ctx.lineWidth = 1 / zoom;
      ctx.setLineDash([6 / zoom, 4 / zoom]);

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
      ctx.restore();
    }

    // 3. 定規（ルーラー）を同期再描画
    if (api._drawRulers) {
      api._drawRulers();
    }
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

        <div class="field" style="border-top:1px solid var(--border); padding-top:8px; gap:6px;">
          <label>ガイド・定規表示（書き出しには含まれません）</label>

          <button class="btn" id="cv-ruler">
            <i class="fa-solid fa-ruler-combined"></i> 定規（ルーラー）：ON
          </button>

          <div style="display:flex; gap:6px; align-items:center;">
            <button class="btn" id="cv-sq-grid" style="flex:1;">
              <i class="fa-solid fa-border-all"></i> 方眼グリッド：OFF
            </button>
            <select id="cv-grid-size" title="方眼グリッドの間隔" style="width:78px;">
              <option value="10">10px</option>
              <option value="20">20px</option>
              <option value="25">25px</option>
              <option value="50" selected>50px</option>
              <option value="100">100px</option>
            </select>
          </div>

          <button class="btn" id="cv-grid">三分割グリッド＆セーフエリア：OFF</button>
        </div>
      `;

      const preset = container.querySelector('#cv-preset');
      const wEl = container.querySelector('#cv-w');
      const hEl = container.querySelector('#cv-h');
      const lockBtn = container.querySelector('#cv-lock-ratio');
      const bgEl = container.querySelector('#cv-bg');
      const transEl = container.querySelector('#cv-trans');
      const rulerEl = container.querySelector('#cv-ruler');
      const sqGridEl = container.querySelector('#cv-sq-grid');
      const gridSizeEl = container.querySelector('#cv-grid-size');
      const gridEl = container.querySelector('#cv-grid');

      function updateLockUI() {
        lockBtn.classList.toggle('btn-primary', aspectLocked);
        lockBtn.innerHTML = aspectLocked
          ? '<i class="fa-solid fa-link"></i>'
          : '<i class="fa-solid fa-link-slash"></i>';
        lockBtn.title = aspectLocked ? '縦横比ロック：ON（クリックで解除）' : '縦横比ロック：OFF（クリックで固定）';
      }

      function updateGuideUI() {
        const rOn = !!api.state.showRuler;
        rulerEl.classList.toggle('btn-primary', rOn);
        rulerEl.innerHTML = `<i class="fa-solid fa-ruler-combined"></i> 定規（ルーラー）：${rOn ? 'ON' : 'OFF'}`;

        const sqOn = !!api.state.showSquareGrid;
        sqGridEl.classList.toggle('btn-primary', sqOn);
        sqGridEl.innerHTML = `<i class="fa-solid fa-border-all"></i> 方眼グリッド：${sqOn ? 'ON' : 'OFF'}`;
        gridSizeEl.value = String(api.state.gridSize || 50);

        const gOn = !!api.state.showGrid;
        gridEl.classList.toggle('btn-primary', gOn);
        gridEl.textContent = `三分割グリッド＆セーフエリア：${gOn ? 'ON' : 'OFF'}`;

        if (api._syncQuickGuideBtns) api._syncQuickGuideBtns();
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
        if (w > 0) hEl.value = Math.max(1, Math.round(w / baseRatio));
      });

      hEl.addEventListener('input', () => {
        if (!aspectLocked) return;
        const h = Number(hEl.value);
        if (h > 0) wEl.value = Math.max(1, Math.round(h * baseRatio));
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

      rulerEl.onclick = () => {
        api.state.showRuler = !api.state.showRuler;
        updateGuideUI();
        api.render();
      };

      sqGridEl.onclick = () => {
        api.state.showSquareGrid = !api.state.showSquareGrid;
        updateGuideUI();
        api.render();
      };

      gridSizeEl.addEventListener('change', () => {
        api.state.gridSize = Number(gridSizeEl.value) || 50;
        if (!api.state.showSquareGrid) api.state.showSquareGrid = true;
        updateGuideUI();
        api.render();
      });

      gridEl.onclick = () => {
        api.state.showGrid = !api.state.showGrid;
        updateGuideUI();
        api.render();
      };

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
        updateGuideUI();
      };

      updateLockUI();
      updateGuideUI();
    }
  }
});
