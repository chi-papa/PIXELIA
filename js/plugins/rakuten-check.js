/**
 * 楽天 商品画像診断（テキスト占有率20%・10×10グリッド判定）プラグイン（PIXELIA v2.0用）
 * - 10×10（100マス）グリッドをオーバーレイ表示（画像書き出しには含まれません）
 * - テキスト／スタンプ（バッジ）レイヤーの占有率をリアルタイム自動計算（回転対応）
 * - 「マス塗りモード」ON時、クリック＆ドラッグで各マスの文字あり／除外を手動切替
 * - 下部ステータスバーにワンクリック切替ボタンを常駐
 */
(() => {
  function ensureInit(api) {
    if (api.state.rakutenCheck === undefined) {
      api.state.rakutenCheck = {
        enabled: false,       // 10×10グリッド表示 ON/OFF
        paintMode: false,     // クリック＆ドラッグでマスを塗るモード
        autoDetect: true,     // テキスト・スタンプの自動検出
        includeBadge: true,   // スタンプ（バッジ）も自動検出に含める
        showFloating: true    // キャンバス左上に簡易判定バッジを表示
      };
    }

    // 二重初期化を防止（mount → init の順に呼ばれても1回だけ実行）
    if (api._rakuten) return;

    // 手動オーバーライド配列（100マス分: null=自動に従う, true=手動ON, false=手動除外）
    const manualCells = new Array(100).fill(null);
    let lastAutoCells = new Array(100).fill(false);
    let lastSummaryKey = '';

    // --- 回転矩形（OBB）とセル矩形（AABB）の交差判定（分離軸定理） ---
    function getObjectCorners(obj) {
      const cx = obj.x + obj.w / 2;
      const cy = obj.y + obj.h / 2;
      const rad = ((obj.rotation || 0) * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const hw = obj.w / 2;
      const hh = obj.h / 2;
      const pts = [
        [-hw, -hh],
        [hw, -hh],
        [hw, hh],
        [-hw, hh]
      ];
      return pts.map(([dx, dy]) => ({
        x: cx + dx * cos - dy * sin,
        y: cy + dx * sin + dy * cos
      }));
    }

    function projectPolygon(pts, ax, ay) {
      let min = Infinity;
      let max = -Infinity;
      for (const p of pts) {
        const d = p.x * ax + p.y * ay;
        if (d < min) min = d;
        if (d > max) max = d;
      }
      return [min, max];
    }

    function polygonsIntersect(a, b) {
      const polys = [a, b];
      for (const poly of polys) {
        for (let i = 0; i < poly.length; i++) {
          const p1 = poly[i];
          const p2 = poly[(i + 1) % poly.length];
          const ax = -(p2.y - p1.y);
          const ay = p2.x - p1.x;
          const [minA, maxA] = projectPolygon(a, ax, ay);
          const [minB, maxB] = projectPolygon(b, ax, ay);
          if (maxA <= minB || maxB <= minA) return false;
        }
      }
      return true;
    }

    // 自動検出マスの計算
    function computeAutoCells() {
      const cells = new Array(100).fill(false);
      const cfg = api.state.rakutenCheck;
      if (!cfg || !cfg.autoDetect) return cells;

      const W = api.state.width || 1000;
      const H = api.state.height || 1000;
      const cellW = W / 10;
      const cellH = H / 10;
      const objs = api.state.objects || [];

      for (const obj of objs) {
        if (!obj.visible) continue;
        const isText = obj.type === 'text' && String(obj.text || '').trim() !== '';
        const isBadge = cfg.includeBadge && obj.type === 'badge';
        if (!isText && !isBadge) continue;
        if (!obj.w || !obj.h) continue;

        const rot = obj.rotation || 0;
        if (Math.abs(rot) < 0.01) {
          // 回転なし：高速AABB判定
          const c0 = Math.max(0, Math.floor(obj.x / cellW));
          const c1 = Math.min(9, Math.floor((obj.x + obj.w - 0.001) / cellW));
          const r0 = Math.max(0, Math.floor(obj.y / cellH));
          const r1 = Math.min(9, Math.floor((obj.y + obj.h - 0.001) / cellH));
          for (let r = r0; r <= r1; r++) {
            for (let c = c0; c <= c1; c++) {
              cells[r * 10 + c] = true;
            }
          }
        } else {
          // 回転あり：OBB交差判定
          const obb = getObjectCorners(obj);
          const xs = obb.map(p => p.x);
          const ys = obb.map(p => p.y);
          const c0 = Math.max(0, Math.floor(Math.min(...xs) / cellW));
          const c1 = Math.min(9, Math.floor((Math.max(...xs) - 0.001) / cellW));
          const r0 = Math.max(0, Math.floor(Math.min(...ys) / cellH));
          const r1 = Math.min(9, Math.floor((Math.max(...ys) - 0.001) / cellH));
          for (let r = r0; r <= r1; r++) {
            for (let c = c0; c <= c1; c++) {
              const x0 = c * cellW;
              const y0 = r * cellH;
              const cellPoly = [
                { x: x0, y: y0 },
                { x: x0 + cellW, y: y0 },
                { x: x0 + cellW, y: y0 + cellH },
                { x: x0, y: y0 + cellH }
              ];
              if (polygonsIntersect(obb, cellPoly)) {
                cells[r * 10 + c] = true;
              }
            }
          }
        }
      }
      return cells;
    }

    function evaluate() {
      const cfg = api.state.rakutenCheck;
      lastAutoCells = computeAutoCells();
      let activeCount = 0;
      let autoCount = 0;
      let manualAddCount = 0;
      let manualSubCount = 0;

      for (let i = 0; i < 100; i++) {
        const autoOn = cfg.autoDetect ? lastAutoCells[i] : false;
        const m = manualCells[i];
        const isOn = m !== null ? m : autoOn;
        if (isOn) activeCount++;
        if (autoOn) autoCount++;
        if (m === true && !autoOn) manualAddCount++;
        if (m === false && autoOn) manualSubCount++;
      }

      const W = api.state.width || 0;
      const H = api.state.height || 0;
      const isSquare = W > 0 && W === H;
      const isSizeOk = W >= 700 && W <= 3840 && H >= 700 && H <= 3840;

      return {
        percent: activeCount,
        isPass: activeCount <= 20,
        autoCount,
        manualAddCount,
        manualSubCount,
        W,
        H,
        isSquare,
        isSizeOk
      };
    }

    // 公開ヘルパー（タブUIとrenderOverlayで共有）
    api._rakuten = {
      manualCells,
      getLastAutoCells: () => lastAutoCells,
      evaluate,
      clearManual() {
        manualCells.fill(null);
        api.render();
      },
      clearAll() {
        api.state.rakutenCheck.autoDetect = false;
        manualCells.fill(null);
        if (api._rakuten.syncUI) api._rakuten.syncUI(true);
        api.render();
      },
      syncUI: null,
      renderTabStats: null,
      updateSummaryDom: null
    };

    // --- クリック＆ドラッグでマスを塗る操作（paintMode ON時のみ捕捉） ---
    const vpCanvas = document.getElementById('viewport');
    const stageWrap = document.getElementById('stage-wrap');
    if (vpCanvas && stageWrap) {
      let isPainting = false;
      let paintTargetValue = true;
      let lastIdx = -1;

      function getCellIndexFromEvent(e) {
        const rect = vpCanvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const zoom = api.state.zoom || 1;
        const wx = (sx - (api.state.panX || 0)) / zoom;
        const wy = (sy - (api.state.panY || 0)) / zoom;
        const W = api.state.width || 0;
        const H = api.state.height || 0;
        if (wx < 0 || wy < 0 || wx >= W || wy >= H) return -1;
        const col = Math.min(9, Math.max(0, Math.floor((wx / W) * 10)));
        const row = Math.min(9, Math.max(0, Math.floor((wy / H) * 10)));
        return row * 10 + col;
      }

      function applyCellPaint(idx, targetOn) {
        if (idx < 0 || idx >= 100) return;
        const cfg = api.state.rakutenCheck;
        const autoOn = cfg.autoDetect ? lastAutoCells[idx] : false;
        manualCells[idx] = targetOn === autoOn ? null : targetOn;
      }

      vpCanvas.addEventListener('mousedown', (e) => {
        const cfg = api.state.rakutenCheck;
        if (!cfg.enabled || !cfg.paintMode) return;
        if (e.button !== 0) return;

        const idx = getCellIndexFromEvent(e);
        if (idx === -1) return;

        e.preventDefault();
        e.stopPropagation();

        lastAutoCells = computeAutoCells();
        const autoOn = cfg.autoDetect ? lastAutoCells[idx] : false;
        const curOn = manualCells[idx] !== null ? manualCells[idx] : autoOn;
        paintTargetValue = !curOn;
        isPainting = true;
        lastIdx = idx;

        applyCellPaint(idx, paintTargetValue);
        api.render();
      }, true);

      window.addEventListener('mousemove', (e) => {
        if (!isPainting) return;
        const idx = getCellIndexFromEvent(e);
        if (idx !== -1 && idx !== lastIdx) {
          lastIdx = idx;
          applyCellPaint(idx, paintTargetValue);
          api.render();
        }
      });

      window.addEventListener('mouseup', () => {
        if (!isPainting) return;
        isPainting = false;
        lastIdx = -1;
      });
    }

    // --- キャンバス左上のフローティング判定バッジ ---
    if (stageWrap && !document.getElementById('pixelia-rakuten-badge')) {
      const badge = document.createElement('div');
      badge.id = 'pixelia-rakuten-badge';
      badge.style.cssText = `
        position: absolute;
        top: 30px;
        left: 30px;
        z-index: 420;
        display: none;
        align-items: center;
        gap: 8px;
        padding: 6px 10px;
        border-radius: 6px;
        background: rgba(15, 23, 42, 0.92);
        border: 1px solid #334155;
        color: #f8fafc;
        font-size: 12px;
        font-weight: 700;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
        user-select: none;
      `;
      badge.innerHTML = `
        <span id="rk-b-status" style="padding:2px 6px; border-radius:4px; font-size:11px;">OK</span>
        <span id="rk-b-pct">0% (0/100)</span>
        <button type="button" id="rk-b-paint" class="btn btn-sm" style="height:22px; padding:0 8px; font-size:11px;">
          <i class="fa-solid fa-hand-pointer"></i> マス塗り: OFF
        </button>
      `;
      stageWrap.appendChild(badge);

      badge.querySelector('#rk-b-paint').onclick = (e) => {
        e.stopPropagation();
        api.state.rakutenCheck.paintMode = !api.state.rakutenCheck.paintMode;
        if (api._rakuten.syncUI) api._rakuten.syncUI(true);
        api.render();
      };
    }

    // --- 下部ステータスバーに常駐トグルボタンを追加 ---
    const statusBar = document.querySelector('.status-bar');
    if (statusBar && !document.getElementById('q-toggle-rakuten')) {
      const targetWrap = document.getElementById('pixelia-quick-guides') || statusBar;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'q-toggle-rakuten';
      btn.className = 'btn btn-sm';
      btn.title = '楽天 テキスト占有率20%診断（10×10グリッド） ON/OFF';
      btn.style.cssText = 'height:20px; padding:0 7px; font-size:10px;';
      btn.innerHTML = '<i class="fa-solid fa-table-cells-large"></i> 楽天20%';
      btn.onclick = () => {
        api.state.rakutenCheck.enabled = !api.state.rakutenCheck.enabled;
        if (!api.state.rakutenCheck.enabled) {
          api.state.rakutenCheck.paintMode = false;
        }
        if (api._rakuten.syncUI) api._rakuten.syncUI(true);
        api.render();
      };
      targetWrap.appendChild(btn);
    }

    // UI更新ヘルパー（値が変わったときだけDOMを書き換える）
    api._rakuten.updateSummaryDom = (res, force = false) => {
      const cfg = api.state.rakutenCheck;
      const key = `${cfg.enabled}|${cfg.paintMode}|${cfg.showFloating}|${res.percent}|${res.autoCount}|${res.manualAddCount}|${res.manualSubCount}|${res.W}x${res.H}`;
      if (!force && key === lastSummaryKey) return;
      lastSummaryKey = key;

      const vp = document.getElementById('viewport');
      if (vp) {
        if (cfg.enabled && cfg.paintMode) {
          vp.style.cursor = 'crosshair';
        } else if (vp.style.cursor === 'crosshair') {
          vp.style.cursor = '';
        }
      }

      const qBtn = document.getElementById('q-toggle-rakuten');
      if (qBtn) qBtn.classList.toggle('btn-primary', !!cfg.enabled);

      const badge = document.getElementById('pixelia-rakuten-badge');
      if (badge) {
        badge.style.display = (cfg.enabled && cfg.showFloating) ? 'inline-flex' : 'none';
        const stEl = badge.querySelector('#rk-b-status');
        const pctEl = badge.querySelector('#rk-b-pct');
        const pBtn = badge.querySelector('#rk-b-paint');
        stEl.textContent = res.isPass ? 'OK' : 'NG';
        stEl.style.background = res.isPass ? '#16a34a' : '#dc2626';
        stEl.style.color = '#ffffff';
        pctEl.textContent = `${res.percent}% (${res.percent}/100マス)`;
        pBtn.classList.toggle('btn-primary', !!cfg.paintMode);
        pBtn.innerHTML = `<i class="fa-solid fa-hand-pointer"></i> マス塗り: ${cfg.paintMode ? 'ON' : 'OFF'}`;
      }

      if (api._rakuten.renderTabStats) {
        api._rakuten.renderTabStats(res);
      }
    };
  }

  ThumbStudio.registerPlugin({
    id: 'v2-rakuten-check',
    name: '楽天診断',

    init(api) {
      ensureInit(api);
    },

    renderOverlay(ctx, api) {
      if (!api._rakuten) return;
      const cfg = api.state.rakutenCheck;
      const res = api._rakuten.evaluate();
      api._rakuten.updateSummaryDom(res, false);

      if (!cfg || !cfg.enabled) return;

      const W = api.state.width;
      const H = api.state.height;
      const zoom = api.state.zoom || 1;
      const cellW = W / 10;
      const cellH = H / 10;
      const autoCells = api._rakuten.getLastAutoCells();
      const manualCells = api._rakuten.manualCells;

      ctx.save();

      // 1. 各マスの塗りつぶし描画
      for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 10; c++) {
          const idx = r * 10 + c;
          const x = c * cellW;
          const y = r * cellH;
          const autoOn = cfg.autoDetect ? autoCells[idx] : false;
          const m = manualCells[idx];
          const isOn = m !== null ? m : autoOn;

          if (isOn) {
            ctx.fillStyle = (m === true)
              ? 'rgba(220, 38, 38, 0.48)'
              : 'rgba(239, 68, 68, 0.32)';
            ctx.fillRect(x, y, cellW, cellH);

            if (m === true) {
              const dotR = Math.max(2.5 / zoom, Math.min(cellW, cellH) * 0.08);
              ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
              ctx.beginPath();
              ctx.arc(x + cellW - dotR * 2, y + dotR * 2, dotR, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (m === false && autoOn) {
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
            ctx.lineWidth = 1 / zoom;
            ctx.beginPath();
            ctx.moveTo(x + 2 / zoom, y + 2 / zoom);
            ctx.lineTo(x + cellW - 2 / zoom, y + cellH - 2 / zoom);
            ctx.stroke();
          }
        }
      }

      // 2. 10×10グリッド線
      ctx.strokeStyle = cfg.paintMode
        ? 'rgba(248, 113, 113, 0.85)'
        : 'rgba(239, 68, 68, 0.55)';
      ctx.lineWidth = 1 / zoom;
      ctx.setLineDash([]);

      ctx.beginPath();
      for (let i = 0; i <= 10; i++) {
        const gx = i * cellW;
        const gy = i * cellH;
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
      }
      ctx.stroke();

      // 3. マス塗りモード中は外周を強調
      if (cfg.paintMode) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.5 / zoom;
        ctx.strokeRect(0, 0, W, H);
      }

      ctx.restore();
    },

    tab: {
      id: 'rakuten',
      label: '楽天診断',
      mount(container, api) {
        // core.js は init() より先に tab.mount() を呼ぶため、ここで確実に初期化する
        ensureInit(api);

        container.innerHTML = `
          <div style="display:flex; flex-direction:column; gap:10px;">
            <!-- 判定スコアカード -->
            <div id="rk-card" style="padding:10px; border-radius:6px; border:1px solid var(--border); background:rgba(15,23,42,0.45);">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                <span style="font-size:11px; color:var(--text-muted); font-weight:600;">テキスト占有率（基準：20%以下）</span>
                <span id="rk-judge-pill" style="padding:2px 8px; border-radius:99px; font-size:11px; font-weight:700; background:#16a34a; color:#fff;">OK</span>
              </div>
              <div style="display:flex; align-items:baseline; gap:8px;">
                <span id="rk-pct-big" style="font-size:26px; font-weight:800; line-height:1;">0%</span>
                <span id="rk-cell-count" style="font-size:12px; color:var(--text-muted);">0 / 100 マス</span>
              </div>
              <div style="margin-top:8px; height:6px; border-radius:3px; background:rgba(255,255,255,0.1); overflow:hidden;">
                <div id="rk-bar" style="height:100%; width:0%; background:#22c55e; transition:width 0.12s;"></div>
              </div>
              <div id="rk-breakdown" style="margin-top:6px; font-size:10px; color:var(--text-muted);">
                自動: 0 / 手動追加: 0 / 手動除外: 0
              </div>
            </div>

            <!-- メイン切替ボタン -->
            <div class="field" style="gap:6px;">
              <button type="button" class="btn" id="rk-toggle-grid">
                <i class="fa-solid fa-table-cells-large"></i> 10×10グリッド表示：OFF
              </button>
              <button type="button" class="btn" id="rk-toggle-paint">
                <i class="fa-solid fa-hand-pointer"></i> クリックでマス塗り：OFF
              </button>
              <div style="font-size:10px; color:var(--text-muted); line-height:1.45;">
                ※「マス塗り」ON時はキャンバス上をクリック／ドラッグで文字マスを直接ON/OFFできます（通常のレイヤー編集時はOFFにしてください）。
              </div>
            </div>

            <!-- 自動検出設定 -->
            <div class="field" style="border-top:1px solid var(--border); padding-top:8px; gap:6px;">
              <label>自動検出オプション</label>
              <label style="display:flex; align-items:center; gap:6px; font-size:11px; cursor:pointer;">
                <input type="checkbox" id="rk-auto-detect" checked>
                テキストレイヤーを自動検出する
              </label>
              <label style="display:flex; align-items:center; gap:6px; font-size:11px; cursor:pointer;">
                <input type="checkbox" id="rk-inc-badge" checked>
                スタンプ（バッジ）も自動検出に含める
              </label>
              <label style="display:flex; align-items:center; gap:6px; font-size:11px; cursor:pointer;">
                <input type="checkbox" id="rk-show-float" checked>
                キャンバス左上に簡易バッジを表示
              </label>
            </div>

            <!-- リセット操作 -->
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn btn-sm" id="rk-reset-manual" style="flex:1;">
                <i class="fa-solid fa-rotate-left"></i> 手動修正をリセット
              </button>
              <button type="button" class="btn btn-sm" id="rk-clear-all" style="flex:1;">
                <i class="fa-regular fa-trash-can"></i> 全マス解除
              </button>
            </div>

            <!-- 楽天ガイドライン基本チェック -->
            <div class="field" style="border-top:1px solid var(--border); padding-top:8px; gap:5px;">
              <label>ガイドライン基本チェック</label>
              <div id="rk-chk-ratio" style="font-size:11px;"></div>
              <div id="rk-chk-size" style="font-size:11px;"></div>
              <div style="font-size:10px; color:var(--text-muted); line-height:1.45; margin-top:2px;">
                ・第1商品画像は「テキスト占有率20%以下」「枠線なし」「単色/写真背景」が基準です。
              </div>
            </div>
          </div>
        `;

        const toggleGridBtn = container.querySelector('#rk-toggle-grid');
        const togglePaintBtn = container.querySelector('#rk-toggle-paint');
        const autoChk = container.querySelector('#rk-auto-detect');
        const badgeChk = container.querySelector('#rk-inc-badge');
        const floatChk = container.querySelector('#rk-show-float');
        const resetManualBtn = container.querySelector('#rk-reset-manual');
        const clearAllBtn = container.querySelector('#rk-clear-all');

        const pillEl = container.querySelector('#rk-judge-pill');
        const pctBigEl = container.querySelector('#rk-pct-big');
        const countEl = container.querySelector('#rk-cell-count');
        const barEl = container.querySelector('#rk-bar');
        const breakdownEl = container.querySelector('#rk-breakdown');
        const chkRatioEl = container.querySelector('#rk-chk-ratio');
        const chkSizeEl = container.querySelector('#rk-chk-size');

        function syncControls() {
          const cfg = api.state.rakutenCheck;
          toggleGridBtn.classList.toggle('btn-primary', !!cfg.enabled);
          toggleGridBtn.innerHTML = `<i class="fa-solid fa-table-cells-large"></i> 10×10グリッド表示：${cfg.enabled ? 'ON' : 'OFF'}`;

          togglePaintBtn.classList.toggle('btn-primary', !!cfg.paintMode);
          togglePaintBtn.innerHTML = `<i class="fa-solid fa-hand-pointer"></i> クリックでマス塗り：${cfg.paintMode ? 'ON' : 'OFF'}`;

          autoChk.checked = !!cfg.autoDetect;
          badgeChk.checked = !!cfg.includeBadge;
          badgeChk.disabled = !cfg.autoDetect;
          floatChk.checked = !!cfg.showFloating;
        }

        api._rakuten.renderTabStats = (res) => {
          pillEl.textContent = res.isPass ? 'OK（基準内）' : 'NG（20%超過）';
          pillEl.style.background = res.isPass ? '#16a34a' : '#dc2626';
          pctBigEl.textContent = `${res.percent}%`;
          pctBigEl.style.color = res.isPass ? '#4ade80' : '#f87171';
          countEl.textContent = `${res.percent} / 100 マス`;

          barEl.style.width = `${Math.min(100, res.percent)}%`;
          barEl.style.background = res.isPass ? '#22c55e' : '#ef4444';

          breakdownEl.textContent = `自動: ${res.autoCount} / 手動追加: +${res.manualAddCount} / 手動除外: -${res.manualSubCount}`;

          chkRatioEl.innerHTML = res.isSquare
            ? `<span style="color:#4ade80;">✔</span> 正方形 (1:1) ：${res.W} × ${res.H}px`
            : `<span style="color:#f59e0b;">▲</span> 正方形ではありません（現在 ${res.W} × ${res.H}px）`;

          chkSizeEl.innerHTML = res.isSizeOk
            ? `<span style="color:#4ade80;">✔</span> 推奨サイズ内（700〜3840px）`
            : `<span style="color:#f59e0b;">▲</span> 推奨サイズ外（700〜3840px推奨 / 書き出し倍率で調整可）`;
        };

        api._rakuten.syncUI = (force = false) => {
          syncControls();
          const res = api._rakuten.evaluate();
          api._rakuten.updateSummaryDom(res, force);
        };

        toggleGridBtn.onclick = () => {
          api.state.rakutenCheck.enabled = !api.state.rakutenCheck.enabled;
          if (!api.state.rakutenCheck.enabled) {
            api.state.rakutenCheck.paintMode = false;
          }
          api._rakuten.syncUI(true);
          api.render();
        };

        togglePaintBtn.onclick = () => {
          const cfg = api.state.rakutenCheck;
          cfg.paintMode = !cfg.paintMode;
          if (cfg.paintMode) cfg.enabled = true;
          api._rakuten.syncUI(true);
          api.render();
        };

        autoChk.onchange = () => {
          api.state.rakutenCheck.autoDetect = autoChk.checked;
          api._rakuten.syncUI(true);
          api.render();
        };

        badgeChk.onchange = () => {
          api.state.rakutenCheck.includeBadge = badgeChk.checked;
          api._rakuten.syncUI(true);
          api.render();
        };

        floatChk.onchange = () => {
          api.state.rakutenCheck.showFloating = floatChk.checked;
          api._rakuten.syncUI(true);
          api.render();
        };

        resetManualBtn.onclick = () => {
          api._rakuten.clearManual();
          api._rakuten.syncUI(true);
        };

        clearAllBtn.onclick = () => {
          api._rakuten.clearAll();
        };

        api._rakuten.syncUI(true);
      }
    }
  });
})();
