/**
 * マルチアートボード管理プラグイン（PIXELIA用）
 * - デフォルト正方形 (500×500) プリセット追加
 * - アートボードの追加（プリセット・カスタムサイズ選択可）
 * - アートボードの選択・切替（キャンバス下部バー＆右パネルタブ）
 * - 複製・名前変更・削除
 */
ThumbStudio.registerPlugin({
  id: 'v2-artboard-manager',
  name: 'アートボード',

  tab: {
    id: 'artboards',
    label: 'アートボード',
    mount(pane, api) {
      const PRESETS = [
        { label: '現在と同じサイズ', w: 0, h: 0 },
        { label: 'デフォルト正方形 (500×500)', w: 500, h: 500 },
        { label: 'YouTube サムネイル (1280×720)', w: 1280, h: 720 },
        { label: 'SNS 正方形 (1080×1080)', w: 1080, h: 1080 },
        { label: 'X 投稿画像 (1200×675)', w: 1200, h: 675 },
        { label: '縦長ストーリー (1080×1920)', w: 1080, h: 1920 },
        { label: 'A4 縦 (1240×1754)', w: 1240, h: 1754 },
        { label: 'カスタムサイズ', w: -1, h: -1 }
      ];

      let boards = [];
      let activeId = null;
      let boardSeq = 1;

      const makeId = () => 'ab_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);

      function syncCanvasTabUI(w, h, bg) {
        const cvW = document.getElementById('cv-w');
        const cvH = document.getElementById('cv-h');
        const cvBg = document.getElementById('cv-bg');
        const cvPreset = document.getElementById('cv-preset');
        if (cvW && w) cvW.value = w;
        if (cvH && h) cvH.value = h;
        if (cvBg && bg && bg !== 'transparent') cvBg.value = bg;
        if (cvPreset && w && h) {
          const key = `${w}x${h}`;
          if ([...cvPreset.options].some(o => o.value === key)) {
            cvPreset.value = key;
          }
        }
      }

      // 初回のアートボードを現在のキャンバス状態から生成
      function ensureInitialized() {
        if (boards.length > 0) return;
        const first = {
          id: makeId(),
          name: 'アートボード 1',
          width: api.state.width || 500,
          height: api.state.height || 500,
          bgColor: api.state.bgColor || '#ffffff',
          objects: api.state.objects || []
        };
        boards.push(first);
        activeId = first.id;
      }

      // 現在の作業状態をアクティブなアートボードへ保存
      function syncCurrentBoard() {
        ensureInitialized();
        const cur = boards.find(b => b.id === activeId);
        if (!cur) return;
        cur.width = api.state.width;
        cur.height = api.state.height;
        cur.bgColor = api.state.bgColor;
        cur.objects = api.state.objects;
      }

      // 指定したアートボードへ切り替え
      function selectBoard(id) {
        if (id === activeId) return;
        syncCurrentBoard();
        const target = boards.find(b => b.id === id);
        if (!target) return;

        activeId = target.id;
        api.state.objects = target.objects;
        api.state.selectedIds = [];
        api.setArtboard(target.width, target.height, target.bgColor);
        syncCanvasTabUI(target.width, target.height, target.bgColor);
        renderAll();
      }

      // 新規アートボードを追加して切り替え
      function addBoard(w, h, bgColor = '#ffffff', customName = '') {
        syncCurrentBoard();
        boardSeq++;
        const newBoard = {
          id: makeId(),
          name: customName || `アートボード ${boardSeq}`,
          width: w || api.state.width || 500,
          height: h || api.state.height || 500,
          bgColor,
          objects: []
        };
        boards.push(newBoard);
        activeId = newBoard.id;
        api.state.objects = newBoard.objects;
        api.state.selectedIds = [];
        api.setArtboard(newBoard.width, newBoard.height, newBoard.bgColor);
        syncCanvasTabUI(newBoard.width, newBoard.height, newBoard.bgColor);
        renderAll();
      }

      // アートボードを複製
      function duplicateBoard(id) {
        syncCurrentBoard();
        const src = boards.find(b => b.id === id);
        if (!src) return;
        boardSeq++;
        const clonedObjects = src.objects.map(o => ({
          ...o,
          id: 'obj_' + Math.random().toString(36).slice(2, 9)
        }));
        const copy = {
          id: makeId(),
          name: src.name + ' コピー',
          width: src.width,
          height: src.height,
          bgColor: src.bgColor,
          objects: clonedObjects
        };
        const idx = boards.findIndex(b => b.id === id);
        boards.splice(idx + 1, 0, copy);
        activeId = copy.id;
        api.state.objects = copy.objects;
        api.state.selectedIds = [];
        api.setArtboard(copy.width, copy.height, copy.bgColor);
        syncCanvasTabUI(copy.width, copy.height, copy.bgColor);
        renderAll();
      }

      // アートボードを削除
      function deleteBoard(id) {
        if (boards.length <= 1) {
          alert('最後のアートボードは削除できません。');
          return;
        }
        syncCurrentBoard();
        const idx = boards.findIndex(b => b.id === id);
        if (idx < 0) return;
        boards.splice(idx, 1);

        if (activeId === id) {
          const next = boards[Math.max(0, idx - 1)];
          activeId = next.id;
          api.state.objects = next.objects;
          api.state.selectedIds = [];
          api.setArtboard(next.width, next.height, next.bgColor);
          syncCanvasTabUI(next.width, next.height, next.bgColor);
        }
        renderAll();
      }

      // --- キャンバス下部のクイック切替バーを作成 ---
      const stageWrap = document.getElementById('stage-wrap');
      let quickBar = document.getElementById('pixelia-artboard-bar');
      if (stageWrap && !quickBar) {
        if (getComputedStyle(stageWrap).position === 'static') {
          stageWrap.style.position = 'relative';
        }
        quickBar = document.createElement('div');
        quickBar.id = 'pixelia-artboard-bar';
        quickBar.style.cssText = `
          position: absolute; bottom: 12px; left: 50%; transform: translateX(-50%);
          z-index: 400; display: flex; align-items: center; gap: 4px;
          padding: 4px 6px; border-radius: 8px;
          background: rgba(15, 23, 42, 0.88); backdrop-filter: blur(6px);
          border: 1px solid var(--border, #334155);
          box-shadow: 0 4px 14px rgba(0,0,0,0.35);
          max-width: 90%; overflow-x: auto;
        `;
        stageWrap.appendChild(quickBar);
      }

      function renderQuickBar() {
        if (!quickBar) return;
        ensureInitialized();
        quickBar.innerHTML = boards.map((b, i) => `
          <button type="button" class="btn btn-sm ${b.id === activeId ? 'btn-primary' : ''}" data-qb-sel="${b.id}" style="white-space:nowrap; font-size:11px; padding:3px 8px;">
            ${i + 1}: ${b.name}
          </button>
        `).join('') + `
          <button type="button" class="btn btn-sm" id="qb-add-btn" title="同じサイズでアートボードを追加" style="padding:3px 8px; font-size:11px;">
            <i class="fa-solid fa-plus"></i>
          </button>
        `;

        quickBar.querySelectorAll('[data-qb-sel]').forEach(btn => {
          btn.onclick = () => selectBoard(btn.dataset.qbSel);
        });
        quickBar.querySelector('#qb-add-btn')?.addEventListener('click', () => {
          addBoard(api.state.width, api.state.height, '#ffffff');
        });
      }

      // --- 右パネル「アートボード」タブ描画 ---
      function renderPane() {
        ensureInitialized();
        const cur = boards.find(b => b.id === activeId);
        if (cur) {
          cur.width = api.state.width;
          cur.height = api.state.height;
        }

        const presetOptions = PRESETS.map((p, idx) =>
          `<option value="${idx}">${p.label}</option>`
        ).join('');

        const listHtml = boards.map((b, idx) => {
          const isAct = b.id === activeId;
          return `
            <div class="ab-card" data-ab-sel="${b.id}" style="
              display: flex; align-items: center; justify-content: space-between; gap: 6px;
              padding: 8px; border-radius: 6px; cursor: pointer;
              border: 1px solid ${isAct ? 'var(--accent, #4f8cff)' : 'var(--border, #334155)'};
              background: ${isAct ? 'rgba(79, 140, 255, 0.14)' : 'var(--bg-panel, #1e293b)'};
            ">
              <div style="min-width:0; flex:1;">
                <div style="font-size:12px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  ${idx + 1}. ${b.name}
                </div>
                <div style="font-size:10px; color:var(--text-muted, #94a3b8);">
                  ${b.width} × ${b.height} px / ${(b.objects || []).length}レイヤー
                </div>
              </div>
              <div style="display:flex; gap:3px;">
                <button type="button" class="btn btn-sm" data-ab-ren="${b.id}" title="名前変更" style="padding:3px 6px;"><i class="fa-solid fa-pen"></i></button>
                <button type="button" class="btn btn-sm" data-ab-dup="${b.id}" title="複製" style="padding:3px 6px;"><i class="fa-regular fa-copy"></i></button>
                <button type="button" class="btn btn-sm" data-ab-del="${b.id}" title="削除" style="padding:3px 6px;"><i class="fa-solid fa-trash"></i></button>
              </div>
            </div>
          `;
        }).join('');

        pane.innerHTML = `
          <div style="display:flex; flex-direction:column; gap:10px;">
            <div class="field">
              <label>新規アートボードを追加</label>
              <select id="ab-preset-sel" style="width:100%;">${presetOptions}</select>
            </div>
            <div id="ab-custom-size" class="field-row" style="display:none;">
              <div class="field"><label>幅 (px)</label><input type="number" id="ab-new-w" value="500" min="50" max="6000"></div>
              <div class="field"><label>高さ (px)</label><input type="number" id="ab-new-h" value="500" min="50" max="6000"></div>
            </div>
            <button type="button" class="btn btn-primary" id="ab-add-btn">
              <i class="fa-solid fa-plus"></i> アートボードを追加
            </button>

            <div style="border-top:1px solid var(--border); padding-top:8px; display:flex; flex-direction:column; gap:6px;">
              <label style="font-size:11px; color:var(--text-muted); font-weight:600;">
                アートボード一覧（クリックで切替）
              </label>
              ${listHtml}
            </div>
          </div>
        `;

        const selEl = pane.querySelector('#ab-preset-sel');
        const customBox = pane.querySelector('#ab-custom-size');
        selEl.addEventListener('change', () => {
          const p = PRESETS[Number(selEl.value)];
          customBox.style.display = p && p.w === -1 ? 'flex' : 'none';
        });

        pane.querySelector('#ab-add-btn').onclick = () => {
          const p = PRESETS[Number(selEl.value)];
          if (!p) return;
          if (p.w === 0) {
            addBoard(api.state.width, api.state.height, '#ffffff');
          } else if (p.w === -1) {
            const cw = Math.max(50, Number(pane.querySelector('#ab-new-w').value) || 500);
            const ch = Math.max(50, Number(pane.querySelector('#ab-new-h').value) || 500);
            addBoard(cw, ch, '#ffffff');
          } else {
            addBoard(p.w, p.h, '#ffffff');
          }
        };

        pane.querySelectorAll('[data-ab-sel]').forEach(card => {
          card.onclick = (e) => {
            if (e.target.closest('button')) return;
            selectBoard(card.dataset.abSel);
          };
        });
        pane.querySelectorAll('[data-ab-ren]').forEach(btn => {
          btn.onclick = (e) => {
            e.stopPropagation();
            const target = boards.find(b => b.id === btn.dataset.abRen);
            if (!target) return;
            const nextName = prompt('アートボード名を入力：', target.name);
            if (nextName && nextName.trim()) {
              target.name = nextName.trim();
              renderAll();
            }
          };
        });
        pane.querySelectorAll('[data-ab-dup]').forEach(btn => {
          btn.onclick = (e) => {
            e.stopPropagation();
            duplicateBoard(btn.dataset.abDup);
          };
        });
        pane.querySelectorAll('[data-ab-del]').forEach(btn => {
          btn.onclick = (e) => {
            e.stopPropagation();
            deleteBoard(btn.dataset.abDel);
          };
        });
      }

      function renderAll() {
        renderPane();
        renderQuickBar();
      }

      // 公開API（他プラグインからも参照可能）
      api.artboards = {
        getList: () => boards,
        getActiveId: () => activeId,
        select: selectBoard,
        add: addBoard,
        duplicate: duplicateBoard,
        remove: deleteBoard
      };

      window.addEventListener('load', renderAll);
      renderAll();
    }
  }
});
