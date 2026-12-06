/**
 * テキストレイヤープラグイン（PIXELIA v2.0）
 * - Google Fonts 動的ロード（17書体：新規4書体追加済み）
 * - 自動折り返し＆高さ自動調整 / フローティング「フィット」ボタン
 * - ダブルクリック直接編集（#inline-editor）
 * - フチ取り・文字間隔・行間・縦横揃え・シャドウプリセット5種
 */
(() => {
  const FONT_LIST = [
    { name: 'Noto Sans JP (ゴシック)', family: '"Noto Sans JP", sans-serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700;900&display=swap' },
    { name: 'IBM Plex Sans JP (モダンゴシック)', family: '"IBM Plex Sans JP", sans-serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+JP:wght@400;700&display=swap' },
    { name: 'Noto Serif JP (明朝)', family: '"Noto Serif JP", serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@400;700&display=swap' },
    { name: 'Shippori Mincho (しっぽり明朝)', family: '"Shippori Mincho", serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@400;700;800&display=swap' },
    { name: 'Zen Old Mincho (クラシック明朝)', family: '"Zen Old Mincho", serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=Zen+Old+Mincho:wght@400;700;900&display=swap' },
    { name: 'M PLUS Rounded 1c (丸ゴシック)', family: '"M PLUS Rounded 1c", sans-serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@700;900&display=swap' },
    { name: 'Dela Gothic One (超極太見出し)', family: '"Dela Gothic One", sans-serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=Dela+Gothic+One&display=swap' },
    { name: 'Potta One (極太ポップ・存在感)', family: '"Potta One", sans-serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=Potta+One&display=swap' },
    { name: 'Zen Maru Gothic (丸ゴシック)', family: '"Zen Maru Gothic", sans-serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@700;900&display=swap' },
    { name: 'Reggae One (ポップ手書き風)', family: '"Reggae One", sans-serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=Reggae+One&display=swap' },
    { name: 'RocknRoll One (レトロインパクト)', family: '"RocknRoll One", sans-serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=RocknRoll+One&display=swap' },
    { name: 'Zen Kurenaido (上品手書き風)', family: '"Zen Kurenaido", sans-serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=Zen+Kurenaido&display=swap' },
    { name: 'Yuji Boku (筆文字・和風)', family: '"Yuji Boku", serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=Yuji+Boku&display=swap' },
    { name: 'Hina Mincho (アンティーク明朝)', family: '"Hina Mincho", serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=Hina+Mincho&display=swap' },
    { name: 'Inter (欧文・UI/モダン)', family: '"Inter", sans-serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap' },
    { name: 'Montserrat (欧文・数字用)', family: '"Montserrat", sans-serif', weight: '900', url: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@700;900&display=swap' },
    { name: 'Oswald (欧文インパクト)', family: '"Oswald", sans-serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=Oswald:wght@600;700&display=swap' }
  ];

  const SHADOW_PRESETS = [
    { id: 'none', label: 'なし', blur: 0, x: 0, y: 0, color: '#000000' },
    { id: 'sharp', label: 'くっきり', blur: 2, x: 4, y: 4, color: '#000000' },
    { id: 'soft', label: 'ふんわり', blur: 18, x: 0, y: 6, color: '#000000' },
    { id: 'solid', label: '立体', blur: 0, x: 6, y: 6, color: '#111111' },
    { id: 'neon', label: 'ネオン', blur: 22, x: 0, y: 0, color: '#00d4ff' }
  ];

  const loadedUrls = new Set();
  function ensureFontLoaded(family, onLoad) {
    const item = FONT_LIST.find(f => f.family === family);
    if (!item || !item.url || loadedUrls.has(item.url)) return;
    loadedUrls.add(item.url);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = item.url;
    link.onload = () => {
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => { if (onLoad) onLoad(); });
      } else if (onLoad) {
        onLoad();
      }
    };
    document.head.appendChild(link);
  }

  // 文字間隔を考慮した1行の幅計測
  function measureLineWidth(ctx, text, letterSpacing) {
    if (!text) return 0;
    const base = ctx.measureText(text).width;
    const ls = Number(letterSpacing) || 0;
    return base + Math.max(0, text.length - 1) * ls;
  }

  // ボックス幅に合わせた自動折り返し
  function getWrappedLines(ctx, obj) {
    const raw = String(obj.text ?? '').split('\n');
    const maxW = Math.max(20, (obj.w || 200) - 8);
    const ls = Number(obj.letterSpacing) || 0;
    const lines = [];

    for (const para of raw) {
      if (para === '') {
        lines.push('');
        continue;
      }
      let cur = '';
      for (const ch of para) {
        const test = cur + ch;
        if (cur && measureLineWidth(ctx, test, ls) > maxW) {
          lines.push(cur);
          cur = ch;
        } else {
          cur = test;
        }
      }
      lines.push(cur);
    }
    return lines;
  }

  // 文字間隔付き描画
  function drawLineWithSpacing(ctx, text, x, y, letterSpacing, mode) {
    const ls = Number(letterSpacing) || 0;
    if (!ls) {
      if (mode === 'stroke') ctx.strokeText(text, x, y);
      else ctx.fillText(text, x, y);
      return;
    }
    let curX = x;
    for (const ch of text) {
      if (mode === 'stroke') ctx.strokeText(ch, curX, y);
      else ctx.fillText(ch, curX, y);
      curX += ctx.measureText(ch).width + ls;
    }
  }

  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');

  function applyFontToCtx(ctx, obj) {
    const weight = obj.fontWeight || '700';
    const size = obj.fontSize || 48;
    const family = obj.fontFamily || FONT_LIST[0].family;
    ctx.font = `${weight} ${size}px ${family}`;
  }

  ThumbStudio.registerPlugin({
    id: 'v2-text-layer',
    name: 'テキスト',
    objectType: 'text',
    layerIcon: '<i class="fa-solid fa-font"></i>',

    init(api) {
      // デフォルトフォントを事前ロード
      ensureFontLoaded(FONT_LIST[0].family, () => api.render());

      // 高さ自動調整APIを登録
      api.autoAdjustTextHeight = (obj, pushHist = false) => {
        if (!obj || obj.type !== 'text') return;
        applyFontToCtx(measureCtx, obj);
        const lines = getWrappedLines(measureCtx, obj);
        const lh = (obj.fontSize || 48) * (obj.lineHeight || 1.25);
        obj.h = Math.max(Math.ceil(lines.length * lh + 12), Math.ceil(lh));
        if (pushHist) api.pushHistory();
        api.render();
      };

      // 幅・高さともに実寸へぴったり吸着
      api.fitTextBox = (obj) => {
        if (!obj || obj.type !== 'text') return;
        applyFontToCtx(measureCtx, obj);
        const rawLines = String(obj.text ?? '').split('\n');
        const ls = Number(obj.letterSpacing) || 0;
        let maxW = 40;
        for (const line of rawLines) {
          maxW = Math.max(maxW, measureLineWidth(measureCtx, line, ls));
        }
        const pad = Math.max(16, (obj.strokeWidth || 0) * 2 + 12);
        const lh = (obj.fontSize || 48) * (obj.lineHeight || 1.25);
        obj.w = Math.ceil(maxW + pad);
        obj.h = Math.max(Math.ceil(rawLines.length * lh + 12), Math.ceil(lh));
        api.pushHistory();
        api.updateAllUI();
      };

      // 右上追従フローティング「フィット」ボタン
      let fitBtn = document.getElementById('pixelia-text-float-fit');
      if (!fitBtn) {
        fitBtn = document.createElement('button');
        fitBtn.id = 'pixelia-text-float-fit';
        fitBtn.className = 'btn btn-sm btn-primary';
        fitBtn.innerHTML = '<i class="fa-solid fa-compress"></i> フィット';
        fitBtn.style.cssText = 'position:fixed; z-index:900; display:none; box-shadow:0 4px 12px rgba(0,0,0,0.35);';
        document.body.appendChild(fitBtn);
      }
      fitBtn.onclick = () => {
        const sel = api.getSelected();
        if (sel && sel.type === 'text') api.fitTextBox(sel);
      };

      // 描画時にフローティングボタン位置を更新
      this._updateFloatFit = () => {
        const sels = api.getSelectedObjects();
        if (sels.length === 1 && sels[0].type === 'text' && sels[0].visible && !sels[0].locked) {
          const sel = sels[0];
          const pt = api.worldToScreen(sel.x + sel.w, sel.y);
          fitBtn.style.display = 'inline-flex';
          fitBtn.style.left = Math.round(pt.x + 8) + 'px';
          fitBtn.style.top = Math.round(pt.y - 28) + 'px';
        } else {
          fitBtn.style.display = 'none';
        }
      };
    },

    renderOverlay(ctx, api) {
      if (this._updateFloatFit) this._updateFloatFit();
    },

    toolButton: {
      icon: '<i class="fa-solid fa-font"></i>',
      label: 'テキスト',
      title: 'テキストレイヤーを追加',
      onClick(api) {
        const defaultFont = FONT_LIST[0];
        ensureFontLoaded(defaultFont.family, () => api.render());
        api.addObject({
          type: 'text',
          name: 'テキスト',
          text: 'テキストを入力',
          x: Math.round(api.state.width / 2 - 220),
          y: Math.round(api.state.height / 2 - 40),
          w: 440,
          h: 84,
          fontFamily: defaultFont.family,
          fontSize: 56,
          fontWeight: defaultFont.weight,
          letterSpacing: 0,
          lineHeight: 1.25,
          align: 'center',
          vAlign: 'middle',
          color: '#111111',
          strokeColor: '#ffffff',
          strokeWidth: 0
        });
      }
    },

    renderObject(ctx, obj, api) {
      ensureFontLoaded(obj.fontFamily, () => api.render());
      applyFontToCtx(ctx, obj);

      const lines = getWrappedLines(ctx, obj);
      const size = obj.fontSize || 48;
      const lh = size * (obj.lineHeight || 1.25);
      const totalH = lines.length * lh;
      const ls = Number(obj.letterSpacing) || 0;

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';

      let startY = obj.y + lh / 2 + 4;
      if (obj.vAlign === 'middle') {
        startY = obj.y + (obj.h - totalH) / 2 + lh / 2;
      } else if (obj.vAlign === 'bottom') {
        startY = obj.y + obj.h - totalH + lh / 2 - 4;
      }

      const align = obj.align || 'left';
      const sw = Number(obj.strokeWidth) || 0;

      lines.forEach((line, i) => {
        const y = startY + i * lh;
        const lineW = measureLineWidth(ctx, line, ls);
        let x = obj.x + 4;
        if (align === 'center') x = obj.x + (obj.w - lineW) / 2;
        else if (align === 'right') x = obj.x + obj.w - lineW - 4;

        if (sw > 0) {
          ctx.lineJoin = 'round';
          ctx.miterLimit = 2;
          ctx.lineWidth = sw * 2;
          ctx.strokeStyle = obj.strokeColor || '#ffffff';
          drawLineWithSpacing(ctx, line, x, y, ls, 'stroke');
        }
        ctx.fillStyle = obj.color || '#111111';
        drawLineWithSpacing(ctx, line, x, y, ls, 'fill');
      });
    },

    onDoubleClick(obj, api) {
      const editor = document.getElementById('inline-editor');
      if (!editor) return;

      const pos = api.worldToScreen(obj.x, obj.y);
      const zoom = api.state.zoom || 1;

      editor.value = obj.text || '';
      editor.style.display = 'block';
      editor.style.position = 'fixed';
      editor.style.left = pos.x + 'px';
      editor.style.top = pos.y + 'px';
      editor.style.width = Math.max(80, obj.w * zoom) + 'px';
      editor.style.height = Math.max(40, obj.h * zoom) + 'px';
      editor.style.fontFamily = obj.fontFamily || FONT_LIST[0].family;
      editor.style.fontSize = Math.max(12, (obj.fontSize || 48) * zoom) + 'px';
      editor.style.fontWeight = obj.fontWeight || '700';
      editor.style.lineHeight = String(obj.lineHeight || 1.25);
      editor.style.textAlign = obj.align || 'left';
      editor.style.color = obj.color || '#111111';
      editor.style.background = 'rgba(20, 22, 27, 0.85)';
      editor.style.border = '2px solid var(--accent)';
      editor.style.borderRadius = '4px';
      editor.style.padding = '4px';
      editor.style.zIndex = '2000';
      editor.focus();
      editor.select();

      const finish = (commit) => {
        editor.removeEventListener('blur', onBlur);
        editor.removeEventListener('keydown', onKey);
        editor.style.display = 'none';
        if (commit && editor.value !== obj.text) {
          obj.text = editor.value;
          if (api.autoAdjustTextHeight) api.autoAdjustTextHeight(obj, true);
          api.updateAllUI();
        }
      };
      const onBlur = () => finish(true);
      const onKey = (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          finish(true);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          finish(false);
        }
      };

      editor.addEventListener('blur', onBlur);
      editor.addEventListener('keydown', onKey);
    },

    renderContextBar(bar, obj, api) {
      const fontOptions = FONT_LIST.map(f =>
        `<option value='${f.family}' ${obj.fontFamily === f.family ? 'selected' : ''}>${f.name}</option>`
      ).join('');

      bar.innerHTML = `
        <div class="ctx-group">
          <span class="ctx-label">フォント</span>
          <select id="ctx-t-font" style="width:170px;">${fontOptions}</select>
        </div>
        <div class="ctx-group">
          <span class="ctx-label">サイズ</span>
          <input type="number" id="ctx-t-size" min="8" max="400" value="${obj.fontSize || 48}" style="width:56px;">
          <span class="ctx-label">色</span>
          <input type="color" id="ctx-t-color" value="${obj.color || '#111111'}" style="width:30px; height:24px;">
        </div>
        <div class="ctx-group">
          <button class="btn btn-sm ${obj.align === 'left' ? 'btn-primary' : ''}" data-align="left"><i class="fa-solid fa-align-left"></i></button>
          <button class="btn btn-sm ${obj.align === 'center' ? 'btn-primary' : ''}" data-align="center"><i class="fa-solid fa-align-center"></i></button>
          <button class="btn btn-sm ${obj.align === 'right' ? 'btn-primary' : ''}" data-align="right"><i class="fa-solid fa-align-right"></i></button>
          <button class="btn btn-sm" id="ctx-t-fit" title="文字サイズに枠をフィット">フィット</button>
        </div>
      `;

      const fontEl = bar.querySelector('#ctx-t-font');
      fontEl.addEventListener('change', () => {
        obj.fontFamily = fontEl.value;
        const found = FONT_LIST.find(f => f.family === obj.fontFamily);
        if (found) obj.fontWeight = found.weight;
        ensureFontLoaded(obj.fontFamily, () => {
          if (api.autoAdjustTextHeight) api.autoAdjustTextHeight(obj, false);
          api.render();
        });
        api.pushHistory();
        api.updateAllUI();
      });

      const sizeEl = bar.querySelector('#ctx-t-size');
      sizeEl.addEventListener('input', () => {
        obj.fontSize = Number(sizeEl.value) || 12;
        if (api.autoAdjustTextHeight) api.autoAdjustTextHeight(obj, false);
      });
      sizeEl.addEventListener('change', () => { api.pushHistory(); api.renderProperties(); });

      const colorEl = bar.querySelector('#ctx-t-color');
      colorEl.addEventListener('input', () => { obj.color = colorEl.value; api.render(); });
      colorEl.addEventListener('change', () => { api.pushHistory(); api.renderProperties(); });

      bar.querySelectorAll('[data-align]').forEach(btn => {
        btn.onclick = () => {
          obj.align = btn.dataset.align;
          api.pushHistory();
          api.updateAllUI();
        };
      });

      bar.querySelector('#ctx-t-fit').onclick = () => {
        if (api.fitTextBox) api.fitTextBox(obj);
      };
    },

    renderProperties(container, obj, api) {
      const fontOptions = FONT_LIST.map(f =>
        `<option value='${f.family}' ${obj.fontFamily === f.family ? 'selected' : ''}>${f.name}</option>`
      ).join('');

      const shadowBtns = SHADOW_PRESETS.map(p =>
        `<button class="btn btn-sm" data-shadow="${p.id}" style="flex:1;">${p.label}</button>`
      ).join('');

      container.innerHTML = `
        <div class="field">
          <label>テキスト内容</label>
          <textarea id="txt-body" rows="3"></textarea>
        </div>
        <div class="field">
          <label>フォント</label>
          <select id="txt-font">${fontOptions}</select>
        </div>
        <div class="field-row">
          <div class="field"><label>サイズ (px)</label><input type="number" id="txt-size" min="8" max="400" value="${obj.fontSize || 48}"></div>
          <div class="field">
            <label>太さ</label>
            <select id="txt-weight">
              <option value="400" ${String(obj.fontWeight) === '400' ? 'selected' : ''}>Regular (400)</option>
              <option value="700" ${String(obj.fontWeight || '700') === '700' ? 'selected' : ''}>Bold (700)</option>
              <option value="900" ${String(obj.fontWeight) === '900' ? 'selected' : ''}>Black (900)</option>
            </select>
          </div>
        </div>
        <div class="field-row">
          <div class="field"><label>文字間隔 (px)</label><input type="number" id="txt-ls" min="-10" max="50" value="${obj.letterSpacing || 0}"></div>
          <div class="field"><label>行間 (倍)</label><input type="number" id="txt-lh" min="0.8" max="3" step="0.05" value="${obj.lineHeight || 1.25}"></div>
        </div>
        <div class="field-row">
          <div class="field">
            <label>横揃え</label>
            <select id="txt-align">
              <option value="left" ${obj.align === 'left' ? 'selected' : ''}>左揃え</option>
              <option value="center" ${obj.align === 'center' ? 'selected' : ''}>中央揃え</option>
              <option value="right" ${obj.align === 'right' ? 'selected' : ''}>右揃え</option>
            </select>
          </div>
          <div class="field">
            <label>縦揃え</label>
            <select id="txt-valign">
              <option value="top" ${obj.vAlign === 'top' ? 'selected' : ''}>上揃え</option>
              <option value="middle" ${(obj.vAlign || 'middle') === 'middle' ? 'selected' : ''}>中央揃え</option>
              <option value="bottom" ${obj.vAlign === 'bottom' ? 'selected' : ''}>下揃え</option>
            </select>
          </div>
        </div>
        <div class="field-row">
          <div class="field"><label>文字色</label><input type="color" id="txt-color" value="${obj.color || '#111111'}"></div>
          <div class="field"><label>フチ色</label><input type="color" id="txt-sc" value="${obj.strokeColor || '#ffffff'}"></div>
        </div>
        <div class="field">
          <label>フチ太さ (px)</label>
          <input type="number" id="txt-sw" min="0" max="30" value="${obj.strokeWidth || 0}">
        </div>
        <div class="field">
          <label>シャドウプリセット</label>
          <div style="display:flex; flex-wrap:wrap; gap:4px;">${shadowBtns}</div>
        </div>
      `;

      const bodyEl = container.querySelector('#txt-body');
      bodyEl.value = obj.text || '';
      bodyEl.addEventListener('input', () => {
        obj.text = bodyEl.value;
        if (api.autoAdjustTextHeight) api.autoAdjustTextHeight(obj, false);
        else api.render();
      });
      bodyEl.addEventListener('change', () => { api.pushHistory(); api.renderContextBar(); });

      const fontEl = container.querySelector('#txt-font');
      fontEl.addEventListener('change', () => {
        obj.fontFamily = fontEl.value;
        const found = FONT_LIST.find(f => f.family === obj.fontFamily);
        if (found) obj.fontWeight = found.weight;
        ensureFontLoaded(obj.fontFamily, () => {
          if (api.autoAdjustTextHeight) api.autoAdjustTextHeight(obj, false);
          api.render();
        });
        api.pushHistory();
        api.updateAllUI();
      });

      const bind = (sel, key, num = false, adjustH = false) => {
        const el = container.querySelector(sel);
        if (!el) return;
        el.addEventListener('input', () => {
          obj[key] = num ? Number(el.value) : el.value;
          if (adjustH && api.autoAdjustTextHeight) api.autoAdjustTextHeight(obj, false);
          else api.render();
        });
        el.addEventListener('change', () => {
          api.pushHistory();
          api.renderContextBar();
        });
      };

      bind('#txt-size', 'fontSize', true, true);
      bind('#txt-weight', 'fontWeight');
      bind('#txt-ls', 'letterSpacing', true, true);
      bind('#txt-lh', 'lineHeight', true, true);
      bind('#txt-align', 'align');
      bind('#txt-valign', 'vAlign');
      bind('#txt-color', 'color');
      bind('#txt-sc', 'strokeColor');
      bind('#txt-sw', 'strokeWidth', true);

      container.querySelectorAll('[data-shadow]').forEach(btn => {
        btn.onclick = () => {
          const preset = SHADOW_PRESETS.find(p => p.id === btn.dataset.shadow);
          if (!preset) return;
          obj.shadowBlur = preset.blur;
          obj.shadowX = preset.x;
          obj.shadowY = preset.y;
          obj.shadowColor = preset.color;
          api.pushHistory();
          api.updateAllUI();
        };
      });
    }
  });
})();
