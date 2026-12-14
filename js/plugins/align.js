/**
 * 整列・等間隔分布タブプラグイン（グループ維持対応）
 */
ThumbStudio.registerPlugin({
  id: 'v2-align-tab',
  name: '整列',
  tab: {
    id: 'align',
    label: '整列',
    mount(container, api) {
      container.innerHTML = `
        <div class="field">
          <label>整列の基準</label>
          <select id="al-base">
            <option value="auto">自動（1個・1グループならボード / 複数なら選択範囲）</option>
            <option value="artboard">常にアートボード基準</option>
          </select>
        </div>
        <div class="field">
          <label>オブジェクトの整列</label>
          <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px;">
            <button class="btn" data-al="left">⇤ 左揃え</button>
            <button class="btn" data-al="centerH">↔ 水平中央</button>
            <button class="btn" data-al="right">⇥ 右揃え</button>
            <button class="btn" data-al="top">⤒ 上揃え</button>
            <button class="btn" data-al="centerV">↕ 垂直中央</button>
            <button class="btn" data-al="bottom">⤓ 下揃え</button>
          </div>
        </div>
        <div class="field">
          <label>等間隔に分布（3個・3グループ以上選択時）</label>
          <div class="field-row">
            <button class="btn" data-dist="h">水平に均等</button>
            <button class="btn" data-dist="v">垂直に均等</button>
          </div>
        </div>
      `;

      const baseEl = container.querySelector('#al-base');

      // 同じ groupId を持つオブジェクトを1つの整列単位（外接矩形）にまとめる
      function buildAlignUnits(sels) {
        const groupMap = new Map();
        const rawUnits = [];

        for (const o of sels) {
          if (o.groupId) {
            if (!groupMap.has(o.groupId)) {
              const bucket = [];
              groupMap.set(o.groupId, bucket);
              rawUnits.push(bucket);
            }
            groupMap.get(o.groupId).push(o);
          } else {
            rawUnits.push([o]);
          }
        }

        return rawUnits
          // グループ内の一部でもロックされている場合は崩れ防止のため移動対象から除外
          .filter(items => !items.some(o => o.locked))
          .map(items => {
            // クリッピングマスク付きグループはマスク枠のサイズを基準にする
            const idSet = new Set(items.map(o => o.id));
            const boundsItems = items.filter(o => !o.clipMaskId || !idSet.has(o.clipMaskId));
            const targetItems = boundsItems.length ? boundsItems : items;

            const minX = Math.min(...targetItems.map(o => o.x));
            const maxX = Math.max(...targetItems.map(o => o.x + o.w));
            const minY = Math.min(...targetItems.map(o => o.y));
            const maxY = Math.max(...targetItems.map(o => o.y + o.h));

            return {
              items,
              x: minX,
              y: minY,
              w: maxX - minX,
              h: maxY - minY
            };
          });
      }

      container.querySelectorAll('[data-al]').forEach(btn => {
        btn.addEventListener('click', () => {
          const units = buildAlignUnits(api.getSelectedObjects());
          if (!units.length) return;

          const useBoard = baseEl.value === 'artboard' || units.length === 1;
          let minX = 0, maxX = api.state.width, minY = 0, maxY = api.state.height;

          if (!useBoard) {
            minX = Math.min(...units.map(u => u.x));
            maxX = Math.max(...units.map(u => u.x + u.w));
            minY = Math.min(...units.map(u => u.y));
            maxY = Math.max(...units.map(u => u.y + u.h));
          }

          const mode = btn.dataset.al;
          for (const u of units) {
            let dx = 0;
            let dy = 0;
            if (mode === 'left') dx = Math.round(minX - u.x);
            if (mode === 'centerH') dx = Math.round((minX + maxX - u.w) / 2 - u.x);
            if (mode === 'right') dx = Math.round(maxX - u.w - u.x);
            if (mode === 'top') dy = Math.round(minY - u.y);
            if (mode === 'centerV') dy = Math.round((minY + maxY - u.h) / 2 - u.y);
            if (mode === 'bottom') dy = Math.round(maxY - u.h - u.y);

            if (dx !== 0 || dy !== 0) {
              for (const o of u.items) {
                o.x = Math.round(o.x + dx);
                o.y = Math.round(o.y + dy);
              }
            }
          }
          api.pushHistory();
          api.updateAllUI();
        });
      });

      container.querySelectorAll('[data-dist]').forEach(btn => {
        btn.addEventListener('click', () => {
          const units = buildAlignUnits(api.getSelectedObjects());
          if (units.length < 3) return;
          const axis = btn.dataset.dist;

          if (axis === 'h') {
            const sorted = [...units].sort((a, b) => a.x - b.x);
            const first = sorted[0];
            const last = sorted[sorted.length - 1];
            const totalW = sorted.reduce((sum, u) => sum + u.w, 0);
            const gap = ((last.x + last.w) - first.x - totalW) / (sorted.length - 1);
            let curX = first.x;
            for (const u of sorted) {
              const dx = Math.round(curX - u.x);
              for (const o of u.items) {
                o.x = Math.round(o.x + dx);
              }
              curX += u.w + gap;
            }
          } else {
            const sorted = [...units].sort((a, b) => a.y - b.y);
            const first = sorted[0];
            const last = sorted[sorted.length - 1];
            const totalH = sorted.reduce((sum, u) => sum + u.h, 0);
            const gap = ((last.y + last.h) - first.y - totalH) / (sorted.length - 1);
            let curY = first.y;
            for (const u of sorted) {
              const dy = Math.round(curY - u.y);
              for (const o of u.items) {
                o.y = Math.round(o.y + dy);
              }
              curY += u.h + gap;
            }
          }
          api.pushHistory();
          api.updateAllUI();
        });
      });
    }
  }
});
