/**
 * キャンバス設定＆三分割グリッド・セーフエリアプラグイン（完全統合版）
 * - アートボード幅・高さの縦横比ロック（ON/OFF）
 * - オブジェクト選択時プロパティ（W/H）への縦横比ロック自動追加（画像はデフォルトON）
 * - 画像選択時の「ボードを写真にフィット（元画像／トリミング後サイズ）」ボタン自動追加
 *   （右プロパティパネル ＆ 上部コンテキストバー両対応）
 * - 外部からのサイズ変更（写真フィット・アートボード切替・Undo/Redo）との自動UI同期
 */
(() => {
  let syncCanvasUIFn = null;
  let lastSyncedW = null;
  let lastSyncedH = null;
  let lastSyncedBg = null;

  ThumbStudio.registerPlugin({
    id: 'v2-canvas-tab',
    name: 'キャンバス',

    init(api) {
      // --- 1. アートボードを写真の元画像（またはクロップ後）サイズにフィット ---
      api.fitArtboardToImage = function(obj) {
        if (!obj || obj.type !== 'image') return;
        const img = obj.imgElement;
        let targetW = img ? (img.naturalWidth || img.width || obj.w) : obj.w;
        let targetH = img ? (img.naturalHeight || img.height || obj.h) : obj.h;

        // 非破壊トリミング情報がある場合は切り抜き後の実寸を優先
        if (obj.crop) {
          const cw = obj.crop.w || obj.crop.sw || obj.crop.width;
          const ch = obj.crop.h || obj.crop.sh || obj.crop.height;
          if (cw > 0 && ch > 0) {
            targetW = cw;
            targetH = ch;
          }
        }

        targetW = Math.max(10, Math.round(targetW || 500));
        targetH = Math.max(10, Math.round(targetH || 500));

        obj.x = 0;
        obj.y = 0;
        obj.w = targetW;
        obj.h = targetH;
        obj.rotation = 0;

        // アートボード更新（fitZoom / pushHistory / updateAllUI が自動実行される）
        api.setArtboard(targetW, targetH);
        if (syncCanvasUIFn) syncCanvasUIFn(true);
      };

      // --- 2. プロパティパネルへの自動拡張（W/H縦横比ロック ＋ 写真フィットボタン） ---
      let isEnhancingProps = false;

      function enhancePropertiesPanel() {
        if (isEnhancingProps) return;
        const pane = document.getElementById('tab-pane-props');
        if (!pane) return;

        const sels = api.getSelectedObjects ? api.getSelectedObjects() : [];
        if (sels.length !== 1) return;
        const sel = sels[0];

        isEnhancingProps = true;
        try {
          // (A) W / H 縦横比ロックボタンの注入
          const pwEl = pane.querySelector('#p-w');
          const phEl = pane.querySelector('#p-h');
          if (pwEl && phEl && !pane.querySelector('#p-lock-aspect')) {
            const row = pwEl.closest('.field-row');
            const hField = phEl.closest('.field');
            if (row && hField) {
              const isLockedInit = sel.lockAspect ?? (sel.type === 'image');
              let baseRatio = Math.max(1, Number(sel.w) || 1) / Math.max(1, Number(sel.h) || 1);

              row.style.gridTemplateColumns = '1fr auto 1fr';
              row.style.alignItems = 'end';
              row.style.gap = '6px';

              const lockBtn = document.createElement('button');
              lockBtn.type = 'button';
              lockBtn.id = 'p-lock-aspect';
              lockBtn.style.cssText = 'height:26px; padding:0 7px;';

              const updateLockBtn = () => {
                const locked = sel.lockAspect ?? (sel.type === 'image');
                lockBtn.className = 'btn btn-sm ' + (locked ? 'btn-primary' : '');
                lockBtn.innerHTML = locked
                  ? '<i class="fa-solid fa-link"></i>'
                  : '<i class="fa-solid fa-link-slash"></i>';
                lockBtn.title = locked
                  ? '縦横比ロック：ON（クリックで解除）'
                  : '縦横比ロック：OFF（クリックで固定）';
              };

              lockBtn.addEventListener('click', () => {
                const nextLocked = !(sel.lockAspect ?? (sel.type === 'image'));
                sel.lockAspect = nextLocked;
                if (nextLocked) {
                  baseRatio = Math.max(1, Number(sel.w) || 1) / Math.max(1, Number(sel.h) || 1);
                }
                updateLockBtn();
              });

              pwEl.addEventListener('input', () => {
                if (pwEl.value === '') return;
                const nw = Number(pwEl.value);
                if (!Number.isFinite(nw) || nw <= 0) return;
                const locked = sel.lockAspect ?? (sel.type === 'image');
                if (locked) {
                  const nh = Math.max(1, Math.round(nw / baseRatio));
                  sel.h = nh;
                  phEl.value = nh;
                  api.render();
                } else {
                  baseRatio = Math.max(1, nw) / Math.max(1, Number(sel.h) || 1);
                }
              });

              phEl.addEventListener('input', () => {
                if (phEl.value === '') return;
                const nh = Number(phEl.value);
                if (!Number.isFinite(nh) || nh <= 0) return;
                const locked = sel.lockAspect ?? (sel.type === 'image');
                if (locked) {
                  const nw = Math.max(1, Math.round(nh * baseRatio));
                  sel.w = nw;
                  pwEl.value = nw;
                  api.render();
                } else {
                  baseRatio = Math.max(1, Number(sel.w) || 1) / Math.max(1, nh);
                }
              });

              updateLockBtn();
              row.insertBefore(lockBtn, hField);
            }
          }

          // (B) 画像選択時：プロパティパネルに「ボードを写真にフィット」ボタンを注入
          if (sel.type === 'image') {
            const slot = pane.querySelector('#plugin-props-slot');
            if (slot && !slot.querySelector('#img-fit-board-btn')) {
              const fitBtn = document.createElement('button');
              fitBtn.type = 'button';
              fitBtn.id = 'img-fit-board-btn';
              fitBtn.className = 'btn';
              fitBtn.title = 'アートボードを写真の元サイズに合わせて配置';
              fitBtn.innerHTML = '<i class="fa-solid fa-expand"></i> ボードを写真にフィット';
              fitBtn.addEventListener('click', () => api.fitArtboardToImage(sel));

              const existingImgFitBtn = slot.querySelector('#img-fit-btn');
              if (existingImgFitBtn && existingImgFitBtn.parentNode) {
                existingImgFitBtn.insertAdjacentElement('afterend', fitBtn);
              } else {
                slot.prepend(fitBtn);
              }
            }
          }
        } finally {
          isEnhancingProps = false;
        }
      }

      // --- 3. コンテキストバーへの自動拡張（画像選択時のショートカットボタン） ---
      let isEnhancingCtxBar = false;

      function enhanceContextBar() {
        if (isEnhancingCtxBar) return;
        const bar = document.getElementById('context-bar');
        if (!bar) return;

        const sels = api.getSelectedObjects ? api.getSelectedObjects() : [];
        if (sels.length !== 1 || sels[0].type !== 'image') return;
        if (bar.querySelector('#ctx-img-fit-board')) return;

        isEnhancingCtxBar = true;
        try {
          const sel = sels[0];
          const grp = document.createElement('div');
          grp.className = 'ctx-group';
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.id = 'ctx-img-fit-board';
          btn.className = 'btn btn-sm';
          btn.title = 'アートボードを写真の元サイズに合わせる';
          btn.innerHTML = '<i class="fa-solid fa-expand"></i> ボードを写真にフィット';
          btn.addEventListener('click', () => api.fitArtboardToImage(sel));
          grp.appendChild(btn);
          bar.appendChild(grp);
        } finally {
          isEnhancingCtxBar = false;
        }
      }

      function setupObservers() {
        const propsPane = document.getElementById('tab-pane-props');
        if (propsPane && !propsPane.dataset.aspectObserverAttached) {
          propsPane.dataset.aspectObserverAttached = '1';
          const obsProps = new MutationObserver(() => enhancePropertiesPanel());
          obsProps.observe(propsPane, { childList: true, subtree: true });
          enhancePropertiesPanel();
        }

        const ctxBar = document.getElementById('context-bar');
        if (ctxBar && !ctxBar.dataset.fitObserverAttached) {
          ctxBar.dataset.fitObserverAttached = '1';
          const obsCtx = new MutationObserver(() => enhanceContextBar());
          obsCtx.observe(ctxBar, { childList: true });
          enhanceContextBar();
        }
      }

      setupObservers();
      window.addEventListener('DOMContentLoaded', setupObservers);
      window.addEventListener('load', setupObservers);
    },

    renderOverlay(ctx, api) {
      // 外部からのサイズ変更（写真フィット・アートボード切替・Undo/Redo）を検知してUI同期
      if (
        syncCanvasUIFn &&
        (api.state.width !== lastSyncedW ||
          api.state.height !== lastSyncedH ||
          api.state.bgColor !== lastSyncedBg)
      ) {
        syncCanvasUIFn(false);
      }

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
            <button type="button" class="btn btn-sm btn-primary" id="cv-lock-ratio" title="縦横比ロック：ON（クリックで解除）" style="height:26px; padding:0 7px;">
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
          lockBtn.title = aspectLocked
            ? '縦横比ロック：ON（クリックで解除）'
            : '縦横比ロック：OFF（クリックで固定）';
        }

        function applyCustomSize() {
          const w = Math.max(50, Math.round(Number(wEl.value) || 500));
          const h = Math.max(50, Math.round(Number(hEl.value) || 500));
          wEl.value = w;
          hEl.value = h;
          baseRatio = w / Math.max(1, h);
          api.setArtboard(w, h);
          syncCanvasUIFn(true);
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
          if (wEl.value === '') return;
          const w = Number(wEl.value);
          if (!Number.isFinite(w) || w <= 0) return;
          if (aspectLocked) {
            hEl.value = Math.max(1, Math.round(w / baseRatio));
          } else {
            baseRatio = w / Math.max(1, Number(hEl.value) || 1);
          }
        });

        hEl.addEventListener('input', () => {
          if (hEl.value === '') return;
          const h = Number(hEl.value);
          if (!Number.isFinite(h) || h <= 0) return;
          if (aspectLocked) {
            wEl.value = Math.max(1, Math.round(h * baseRatio));
          } else {
            baseRatio = Math.max(1, Number(wEl.value) || 1) / h;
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
          syncCanvasUIFn(true);
        });

        container.querySelector('#cv-apply').onclick = applyCustomSize;

        bgEl.addEventListener('input', () => {
          api.setArtboard(null, null, bgEl.value);
          syncCanvasUIFn(true);
        });

        transEl.onclick = () => {
          const isTrans = api.state.bgColor === 'transparent';
          api.setArtboard(null, null, isTrans ? bgEl.value : 'transparent');
          syncCanvasUIFn(true);
        };

        gridEl.onclick = () => {
          api.state.showGrid = !api.state.showGrid;
          gridEl.textContent = `三分割グリッド＆セーフエリア：${api.state.showGrid ? 'ON' : 'OFF'}`;
          api.render();
        };

        syncCanvasUIFn = (force = false) => {
          const w = api.state.width || 500;
          const h = api.state.height || 500;
          const bg = api.state.bgColor;
          lastSyncedW = w;
          lastSyncedH = h;
          lastSyncedBg = bg;

          const isEditingSize = document.activeElement === wEl || document.activeElement === hEl;
          if (force || !isEditingSize) {
            wEl.value = w;
            hEl.value = h;
            baseRatio = w / Math.max(1, h);
          }

          const key = `${w}x${h}`;
          if ([...preset.options].some(o => o.value === key)) {
            preset.value = key;
          }

          if (bg === 'transparent') {
            transEl.textContent = '透過解除';
          } else {
            if (bg) bgEl.value = bg;
            transEl.textContent = '透過にする';
          }
        };

        api.syncCanvasUI = syncCanvasUIFn;
        updateLockUI();
        syncCanvasUIFn(true);
      }
    }
  });
})();
