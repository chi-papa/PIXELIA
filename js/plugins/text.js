/**
 * テキストレイヤープラグイン（PIXELIA用）
 * - 横幅維持＋自動折り返し＆高さ(H)自動調整 / 右上フローティング「フィット」ボタン
 * - テキストボックス背景色（ON/OFF切替対応）・背景角丸・背景余白（パディング）
 * - Google Fonts 対応 / 縦横揃え / フチ文字 / テキストシャドウプリセット
 */
ThumbStudio.registerPlugin({
  id: 'v2-text-layer',
  name: 'テキスト',
  objectType: 'text',
  layerIcon: '<i class="fa-solid fa-font"></i>',

  init(api) {
    const FONT_LIST = [
      // --- ゴシック・モダン ---
      { name: 'Noto Sans JP (ゴシック)', family: '"Noto Sans JP", sans-serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700;900&display=swap' },
      { name: 'IBM Plex Sans JP (モダンゴシック)', family: '"IBM Plex Sans JP", sans-serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+JP:wght@400;700&display=swap' },
      { name: 'Zen Kaku Gothic New (洗練ゴシック)', family: '"Zen Kaku Gothic New", sans-serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@400;700;900&display=swap' },

      // --- 高級感・明朝・上品系 ---
      { name: 'Noto Serif JP (王道明朝)', family: '"Noto Serif JP", serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@400;700&display=swap' },
      { name: 'Shippori Mincho (しっぽり明朝)', family: '"Shippori Mincho", serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@400;700;800&display=swap' },
      { name: 'Shippori Mincho B1 (高級見出し明朝)', family: '"Shippori Mincho B1", serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=Shippori+Mincho+B1:wght@400;700;800&display=swap' },
      { name: 'Zen Old Mincho (クラシック明朝)', family: '"Zen Old Mincho", serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=Zen+Old+Mincho:wght@400;700;900&display=swap' },
      { name: 'Kaisei Opti (モダン高級明朝)', family: '"Kaisei Opti", serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=Kaisei+Opti:wght@400;700&display=swap' },
      { name: 'Kaisei Tokumin (極太高級明朝)', family: '"Kaisei Tokumin", serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=Kaisei+Tokumin:wght@400;700;800&display=swap' },
      { name: 'Kaisei Decol (おしゃれ装飾明朝)', family: '"Kaisei Decol", serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=Kaisei+Decol:wght@400;700&display=swap' },
      { name: 'Hina Mincho (アンティーク明朝)', family: '"Hina Mincho", serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=Hina+Mincho&display=swap' },
      { name: 'Klee One (上品・硬筆明朝)', family: '"Klee One", cursive', weight: '400', url: 'https://fonts.googleapis.com/css2?family=Klee+One:wght@400;600&display=swap' },
      { name: 'Zen Kurenaido (上品手書き風)', family: '"Zen Kurenaido", sans-serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=Zen+Kurenaido&display=swap' },
      { name: 'Yuji Boku (筆文字・和風高級)', family: '"Yuji Boku", serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=Yuji+Boku&display=swap' },

      // --- 丸ゴシック・ポップ・インパクト ---
      { name: 'M PLUS Rounded 1c (丸ゴシック)', family: '"M PLUS Rounded 1c", sans-serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@700;900&display=swap' },
      { name: 'Zen Maru Gothic (丸ゴシック)', family: '"Zen Maru Gothic", sans-serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@700;900&display=swap' },
      { name: 'Kiwi Maru (ゆるかわ丸文字)', family: '"Kiwi Maru", serif', weight: '500', url: 'https://fonts.googleapis.com/css2?family=Kiwi+Maru:wght@400;500&display=swap' },
      { name: 'Dela Gothic One (超極太見出し)', family: '"Dela Gothic One", sans-serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=Dela+Gothic+One&display=swap' },
      { name: 'Potta One (極太ポップ・存在感)', family: '"Potta One", sans-serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=Potta+One&display=swap' },
      { name: 'Reggae One (ポップ手書き風)', family: '"Reggae One", sans-serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=Reggae+One&display=swap' },
      { name: 'RocknRoll One (レトロインパクト)', family: '"RocknRoll One", sans-serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=RocknRoll+One&display=swap' },
      { name: 'Rampart One (立体・縁取り風)', family: '"Rampart One", sans-serif', weight: '400', url: 'https://fonts.googleapis.com/css2?family=Rampart+One&display=swap' },

      // --- 欧文 ---
      { name: 'Inter (欧文・UI/モダン)', family: '"Inter", sans-serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;700;900&display=swap' },
      { name: 'Montserrat (欧文・数字用)', family: '"Montserrat", sans-serif', weight: '900', url: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@700;900&display=swap' },
      { name: 'Oswald (欧文インパクト)', family: '"Oswald", sans-serif', weight: '700', url: 'https://fonts.googleapis.com/css2?family=Oswald:wght@600;700&display=swap' }
    ];

    const SHADOW_PRESETS = {
      none:  { label: 'なし',     shadowBlur: 0,  shadowX: 0, shadowY: 0, shadowColor: '#000000' },
      crisp: { label: 'くっきり', shadowBlur: 4,  shadowX: 3, shadowY: 3, shadowColor: '#000000' },
      soft:  { label: 'ふんわり', shadowBlur: 18, shadowX: 0, shadowY: 6, shadowColor: '#000000' },
      hard:  { label: '立体',     shadowBlur: 0,  shadowX: 5, shadowY: 5, shadowColor: '#000000' },
      neon:  { label: 'ネオン',   shadowBlur: 22, shadowX: 0, shadowY: 0, shadowColor: '#00e5ff' }
    };

    const loadedFonts = new Set();

    api.loadGoogleFont = function(fontFamily) {
      const match = FONT_LIST.find(f => f.family === fontFamily);
      if (!match || loadedFonts.has(match.family)) return;
      loadedFonts.add(match.family);

      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = match.url;
      link.onload = () => {
        if (document.fonts) {
          document.fonts.ready.then(() => api.render());
        } else {
          api.render();
        }
      };
      document.head.appendChild(link);
    };

    FONT_LIST.forEach(f => api.loadGoogleFont(f.family));
    if (document.fonts) {
      document.fonts.ready.then(() => api.render());
    }

    // テキスト右上に追従表示するフローティング「フィット」ボタン
    let floatFitBtn = document.getElementById('pixelia-text-float-fit');
    if (!floatFitBtn) {
      floatFitBtn = document.createElement('button');
      floatFitBtn.id = 'pixelia-text-float-fit';
      floatFitBtn.type = 'button';
      floatFitBtn.title = '枠をテキスト実寸にぴったり合わせる';
      floatFitBtn.innerHTML = '<i class="fa-solid fa-compress"></i> フィット';
      floatFitBtn.style.cssText = `
        position: fixed; z-index: 900; display: none;
        align-items: center; gap: 4px; padding: 3px 8px;
        border-radius: 4px; border: 1px solid #4f8cff;
        background: rgba(15, 23, 42, 0.92); color: #ffffff;
        font-size: 11px; font-weight: 600; cursor: pointer;
        box-shadow: 0 2px 8px rgba(0,0,0,0.35);
        transform: translate(-100%, -100%); white-space: nowrap;
      `;
      floatFitBtn.addEventListener('mousedown', (e) => e.stopPropagation());
      floatFitBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const sel = api.getSelected && api.getSelected();
        if (sel && sel.type === 'text') {
          api.fitTextBox(sel, { recordHistory: true });
        }
      });
      document.body.appendChild(floatFitBtn);
    }

    function getBgPad(obj) {
      const hasBg = obj.bgColor && obj.bgColor !== 'transparent';
      if (!hasBg) return 0;
      return Math.max(0, Number(obj.bgPadding ?? 12));
    }

    // ボックス幅に合わせて自動折り返しした行配列を返す
    api.getWrappedTextLines = function(ctx, obj, overrideMaxW = null) {
      const rawLines = String(obj.text || '').split('\n');
      const baseW = overrideMaxW !== null ? overrideMaxW : (obj.w || 200);
      const pad = getBgPad(obj);
      const maxW = Math.max(20, baseW - (obj.strokeWidth || 0) * 2 - pad * 2);
      const result = [];

      for (const para of rawLines) {
        if (para === '') {
          result.push('');
          continue;
        }
        let line = '';
        for (const ch of Array.from(para)) {
          const test = line + ch;
          if (line && ctx.measureText(test).width > maxW) {
            result.push(line);
            line = ch;
          } else {
            line = test;
          }
        }
        if (line) result.push(line);
      }
      return result.length ? result : [''];
    };

    // 横幅(W)を維持したまま、自動折り返し後の行数に合わせて高さ(H)だけ自動調整
    api.autoAdjustTextHeight = function(obj, recordHistory = false) {
      const vp = document.getElementById('viewport');
      const ctx = vp ? vp.getContext('2d') : document.createElement('canvas').getContext('2d');
      ctx.save();
      const fontSize = obj.fontSize || 48;
      const lh = fontSize * (obj.lineHeight || 1.25);
      ctx.font = `${obj.fontWeight || '700'} ${fontSize}px ${obj.fontFamily || '"Noto Sans JP", sans-serif'}`;
      if ('letterSpacing' in ctx) {
        ctx.letterSpacing = (obj.letterSpacing || 0) + 'px';
      }

      const lines = api.getWrappedTextLines(ctx, obj, obj.w);
      ctx.restore();

      const bgPad = getBgPad(obj);
      const padY = Math.max(12, (obj.strokeWidth || 0) * 2 + 8) + bgPad * 2;
      const requiredH = Math.ceil((lines.length - 1) * lh + fontSize + padY);
      obj.h = Math.max(Math.ceil(fontSize + padY), requiredH);

      if (recordHistory) {
        api.pushHistory();
        api.updateAllUI();
      } else {
        api.render();
      }
    };

    // 右上「フィット」ボタン用：幅・高さともにテキスト実寸へぴったり合わせる
    api.fitTextBox = function(obj, opts = {}) {
      const { recordHistory = true } = opts;
      const vp = document.getElementById('viewport');
      const ctx = vp ? vp.getContext('2d') : document.createElement('canvas').getContext('2d');
      ctx.save();
      const fontSize = obj.fontSize || 48;
      const lh = fontSize * (obj.lineHeight || 1.25);
      ctx.font = `${obj.fontWeight || '700'} ${fontSize}px ${obj.fontFamily || '"Noto Sans JP", sans-serif'}`;
      if ('letterSpacing' in ctx) {
        ctx.letterSpacing = (obj.letterSpacing || 0) + 'px';
      }

      const lines = api.getWrappedTextLines(ctx, obj, obj.w);
      let maxLineW = 24;
      for (const line of lines) {
        const w = ctx.measureText(line).width;
        if (w > maxLineW) maxLineW = w;
      }
      ctx.restore();

      const bgPad = getBgPad(obj);
      const padX = Math.max(12, (obj.strokeWidth || 0) * 2 + 8) + bgPad * 2;
      const padY = Math.max(10, (obj.strokeWidth || 0) * 2 + 4) + bgPad * 2;
      const newW = Math.ceil(maxLineW + padX);
      const newH = Math.ceil((lines.length - 1) * lh + fontSize + padY);

      if (obj.align === 'center') {
        obj.x = Math.round(obj.x + (obj.w - newW) / 2);
      } else if (obj.align === 'right') {
        obj.x = Math.round(obj.x + (obj.w - newW));
      }
      const vAlign = obj.vAlign || 'top';
      if (vAlign === 'middle') {
        obj.y = Math.round(obj.y + (obj.h - newH) / 2);
      } else if (vAlign === 'bottom') {
        obj.y = Math.round(obj.y + (obj.h - newH));
      }

      obj.w = newW;
      obj.h = newH;

      if (recordHistory) {
        api.pushHistory();
        api.updateAllUI();
      } else {
        api.render();
      }
    };

    api.getFontList = () => FONT_LIST;
    api.getTextShadowPresets = () => SHADOW_PRESETS;
  },

  // 描画のたびに右上フローティング「フィット」ボタンの位置を同期
  renderOverlay(ctx, api) {
    const btn = document.getElementById('pixelia-text-float-fit');
    if (!btn) return;

    const sels = api.getSelectedObjects ? api.getSelectedObjects() : [];
    const editor = document.getElementById('inline-editor');
    const isEditing = editor && editor.style.display === 'block';

    if (sels.length !== 1 || sels[0].type !== 'text' || !sels[0].visible || sels[0].locked || isEditing) {
      btn.style.display = 'none';
      return;
    }

    const sel = sels[0];
    let rx = sel.x + sel.w;
    let ry = sel.y;
    if (sel.rotation) {
      const cx = sel.x + sel.w / 2;
      const cy = sel.y + sel.h / 2;
      const rad = (sel.rotation * Math.PI) / 180;
      const dx = rx - cx;
      const dy = ry - cy;
      rx = cx + dx * Math.cos(rad) - dy * Math.sin(rad);
      ry = cy + dx * Math.sin(rad) + dy * Math.cos(rad);
    }

    const pt = api.worldToScreen(rx, ry);
    btn.style.left = Math.round(pt.x) + 'px';
    btn.style.top = Math.round(pt.y - 8) + 'px';
    btn.style.display = 'inline-flex';
  },

  toolButton: {
    icon: '<i class="fa-solid fa-font"></i>',
    label: '文字',
    title: 'テキストを追加（ダブルクリックで直接編集）',
    onClick(api) {
      const defaultW = Math.round(api.state.width * 0.85);
      const item = api.addObject({
        type: 'text',
        name: '見出しテキスト',
        text: 'サンプル見出し',
        x: Math.round((api.state.width - defaultW) / 2),
        y: Math.round(api.state.height * 0.42),
        w: defaultW,
        h: 100,
        fontSize: 72,
        fontWeight: '700',
        fontFamily: '"Noto Sans JP", sans-serif',
        color: '#111111',
        strokeColor: '#ffffff',
        strokeWidth: 0,
        bgColor: 'transparent',
        lastBgColor: '#fde047',
        bgRadius: 0,
        bgPadding: 12,
        align: 'center',
        vAlign: 'middle',
        lineHeight: 1.25,
        letterSpacing: 0
      });
      if (api.autoAdjustTextHeight) {
        api.autoAdjustTextHeight(item, false);
        item.y = Math.round((api.state.height - item.h) / 2);
        api.updateAllUI();
      }
    }
  },

  onDoubleClick(obj, api) {
    const editor = document.getElementById('inline-editor');
    const pt = api.worldToScreen(obj.x, obj.y);
    const zoom = api.state.zoom || 1;
    const w = Math.max(240, Math.round(obj.w * zoom));
    const h = Math.max(84, Math.round(obj.h * zoom));

    const floatBtn = document.getElementById('pixelia-text-float-fit');
    if (floatBtn) floatBtn.style.display = 'none';

    editor.value = obj.text || '';
    editor.style.left = Math.round(pt.x) + 'px';
    editor.style.top = Math.round(pt.y) + 'px';
    editor.style.width = w + 'px';
    editor.style.height = h + 'px';
    editor.style.fontSize = Math.max(14, Math.round((obj.fontSize || 48) * zoom * 0.6)) + 'px';
    editor.style.fontFamily = obj.fontFamily || '"Noto Sans JP", sans-serif';
    editor.style.fontWeight = obj.fontWeight || '700';
    editor.style.lineHeight = '1.35';
    editor.style.letterSpacing = '0px';
    editor.style.textAlign = obj.align || 'center';
    editor.style.padding = '6px';
    editor.style.display = 'block';
    editor.focus();
    editor.select();

    const finish = () => {
      if (editor.style.display === 'none') return;
      obj.text = editor.value;
      editor.style.display = 'none';
      editor.removeEventListener('blur', finish);
      editor.removeEventListener('keydown', onKey);
      if (api.autoAdjustTextHeight) {
        api.autoAdjustTextHeight(obj, true);
      } else {
        api.pushHistory();
        api.updateAllUI();
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape' || (e.ctrlKey && e.key === 'Enter')) {
        e.preventDefault();
        finish();
      }
    };
    editor.addEventListener('blur', finish);
    editor.addEventListener('keydown', onKey);
  },

  renderObject(ctx, obj, api) {
    if (api && api.loadGoogleFont && obj.fontFamily) {
      api.loadGoogleFont(obj.fontFamily);
    }

    const hasBg = obj.bgColor && obj.bgColor !== 'transparent';
    const bgPad = hasBg ? Math.max(0, Number(obj.bgPadding ?? 12)) : 0;

    // 1. 背景ボックス描画（テキストシャドウが背景ににじまないよう分離）
    if (hasBg) {
      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = obj.bgColor;
      const r = Math.min(Math.max(0, Number(obj.bgRadius) || 0), obj.w / 2, obj.h / 2);
      ctx.beginPath();
      if (r > 0 && ctx.roundRect) {
        ctx.roundRect(obj.x, obj.y, obj.w, obj.h, r);
      } else {
        ctx.rect(obj.x, obj.y, obj.w, obj.h);
      }
      ctx.fill();
      ctx.restore();
    }

    // 2. テキスト描画
    const fontSize = obj.fontSize || 48;
    const lh = fontSize * (obj.lineHeight || 1.25);
    ctx.font = `${obj.fontWeight || '700'} ${fontSize}px ${obj.fontFamily || '"Noto Sans JP", sans-serif'}`;
    ctx.textBaseline = 'top';
    ctx.textAlign = obj.align || 'center';
    if ('letterSpacing' in ctx) {
      ctx.letterSpacing = (obj.letterSpacing || 0) + 'px';
    }

    const lines = api && api.getWrappedTextLines
      ? api.getWrappedTextLines(ctx, obj)
      : String(obj.text || '').split('\n');

    let tx = obj.x + bgPad;
    if (obj.align === 'center') tx = obj.x + obj.w / 2;
    else if (obj.align === 'right') tx = obj.x + obj.w - bgPad;

    const totalHeight = (lines.length - 1) * lh + fontSize;
    const vAlign = obj.vAlign || 'top';
    let startY = obj.y + bgPad;
    if (vAlign === 'middle') {
      startY = obj.y + (obj.h - totalHeight) / 2;
    } else if (vAlign === 'bottom') {
      startY = obj.y + obj.h - totalHeight - bgPad;
    }

    lines.forEach((line, i) => {
      const ty = startY + i * lh;
      if (obj.strokeWidth > 0) {
        ctx.lineJoin = 'round';
        ctx.strokeStyle = obj.strokeColor || '#ffffff';
        ctx.lineWidth = obj.strokeWidth * 2;
        ctx.strokeText(line, tx, ty);
      }
      ctx.fillStyle = obj.color || '#111111';
      ctx.fillText(line, tx, ty);
    });
  },

  renderContextBar(bar, obj, api) {
    const fonts = api.getFontList ? api.getFontList() : [];
    const fontOptions = fonts.map(f =>
      `<option value='${f.family}' ${obj.fontFamily === f.family ? 'selected' : ''}>${f.name}</option>`
    ).join('');
    const curValign = obj.vAlign || 'top';
    const hasBg = !!(obj.bgColor && obj.bgColor !== 'transparent');
    const bgVal = hasBg ? obj.bgColor : (obj.lastBgColor || '#fde047');

    bar.innerHTML = `
      <div class="ctx-group">
        <select id="ctx-t-font" style="width:155px; font-size:11px;">
          ${fontOptions}
        </select>
        <input type="number" id="ctx-t-size" value="${obj.fontSize}" style="width:52px;" title="文字サイズ">
      </div>
      <div class="ctx-group">
        <span class="ctx-label">文字色</span>
        <input type="color" id="ctx-t-col" value="${obj.color}" style="width:28px; height:24px;">
        <span class="ctx-label">フチ</span>
        <input type="color" id="ctx-t-scol" value="${obj.strokeColor}" style="width:28px; height:24px;">
        <input type="number" id="ctx-t-sw" min="0" max="40" value="${obj.strokeWidth}" style="width:40px;">
      </div>
      <div class="ctx-group">
        <span class="ctx-label">背景</span>
        <button type="button" class="btn btn-sm ${hasBg ? 'btn-primary' : ''}" id="ctx-t-bg-toggle" title="背景色のON/OFFを切り替え">${hasBg ? 'ON' : 'OFF'}</button>
        <input type="color" id="ctx-t-bg" value="${bgVal}" style="width:28px; height:24px;" title="背景色を選択（選ぶと自動でON）">
      </div>
      <div class="ctx-group">
        <button class="btn btn-sm ${obj.align === 'left' ? 'btn-primary' : ''}" data-al="left" title="左揃え">左</button>
        <button class="btn btn-sm ${obj.align === 'center' ? 'btn-primary' : ''}" data-al="center" title="中央揃え">中</button>
        <button class="btn btn-sm ${obj.align === 'right' ? 'btn-primary' : ''}" data-al="right" title="右揃え">右</button>
      </div>
      <div class="ctx-group">
        <button class="btn btn-sm ${curValign === 'top' ? 'btn-primary' : ''}" data-val="top" title="上揃え">上</button>
        <button class="btn btn-sm ${curValign === 'middle' ? 'btn-primary' : ''}" data-val="middle" title="上下中央">央</button>
        <button class="btn btn-sm ${curValign === 'bottom' ? 'btn-primary' : ''}" data-val="bottom" title="下揃え">下</button>
      </div>
    `;

    const fontEl = bar.querySelector('#ctx-t-font');
    fontEl.addEventListener('change', () => {
      obj.fontFamily = fontEl.value;
      const match = fonts.find(f => f.family === obj.fontFamily);
      if (match) obj.fontWeight = match.weight;
      if (api.loadGoogleFont) api.loadGoogleFont(obj.fontFamily);
      api.pushHistory();
      api.updateAllUI();
      if (document.fonts) {
        document.fonts.load(`${obj.fontWeight} ${obj.fontSize}px ${obj.fontFamily}`).then(() => api.render());
      }
    });

    const bgEl = bar.querySelector('#ctx-t-bg');
    const bgToggleBtn = bar.querySelector('#ctx-t-bg-toggle');
    bgEl.addEventListener('input', () => {
      obj.bgColor = bgEl.value;
      obj.lastBgColor = bgEl.value;
      if (obj.bgPadding === undefined) obj.bgPadding = 12;
      bgToggleBtn.textContent = 'ON';
      bgToggleBtn.classList.add('btn-primary');
      api.render();
    });
    bgEl.addEventListener('change', () => {
      obj.bgColor = bgEl.value;
      obj.lastBgColor = bgEl.value;
      api.pushHistory();
      api.updateAllUI();
    });
    bgToggleBtn.onclick = () => {
      if (obj.bgColor && obj.bgColor !== 'transparent') {
        obj.lastBgColor = obj.bgColor;
        obj.bgColor = 'transparent';
      } else {
        obj.bgColor = bgEl.value || obj.lastBgColor || '#fde047';
        obj.lastBgColor = obj.bgColor;
        if (obj.bgPadding === undefined) obj.bgPadding = 12;
      }
      api.pushHistory();
      api.updateAllUI();
    };

    const bind = (sel, key, num = false, adjustH = false) => {
      const el = bar.querySelector(sel);
      if (!el) return;
      el.addEventListener('input', () => {
        obj[key] = num ? Number(el.value) : el.value;
        if (adjustH && api.autoAdjustTextHeight) api.autoAdjustTextHeight(obj, false);
        else api.render();
      });
      el.addEventListener('change', () => { api.pushHistory(); api.renderProperties(); });
    };
    bind('#ctx-t-size', 'fontSize', true, true);
    bind('#ctx-t-col', 'color');
    bind('#ctx-t-scol', 'strokeColor');
    bind('#ctx-t-sw', 'strokeWidth', true);

    bar.querySelectorAll('[data-al]').forEach(b => {
      b.onclick = () => { obj.align = b.dataset.al; api.pushHistory(); api.updateAllUI(); };
    });
    bar.querySelectorAll('[data-val]').forEach(b => {
      b.onclick = () => { obj.vAlign = b.dataset.val; api.pushHistory(); api.updateAllUI(); };
    });
  },

  renderProperties(container, obj, api) {
    const fonts = api.getFontList ? api.getFontList() : [];
    const fontOptions = fonts.map(f =>
      `<option value='${f.family}' ${obj.fontFamily === f.family ? 'selected' : ''}>${f.name}</option>`
    ).join('');
    const presets = api.getTextShadowPresets ? api.getTextShadowPresets() : {};
    const curValign = obj.vAlign || 'top';
    const hasBg = !!(obj.bgColor && obj.bgColor !== 'transparent');
    const bgVal = hasBg ? obj.bgColor : (obj.lastBgColor || '#fde047');

    const shadowBtnsHtml = Object.entries(presets).map(([key, p]) =>
      `<button type="button" class="btn btn-sm" data-shadow-preset="${key}" style="flex:1; font-size:10px; padding:4px 2px;">${p.label}</button>`
    ).join('');

    container.innerHTML = `
      <div class="field">
        <label>テキスト（ダブルクリックで直接編集可）</label>
        <textarea id="txt-val" rows="3"></textarea>
      </div>
      <div class="field">
        <label>フォントファミリー</label>
        <select id="txt-font" style="width:100%;">${fontOptions}</select>
      </div>
      <div class="field-row">
        <div class="field"><label>サイズ (px)</label><input type="number" id="txt-size" value="${obj.fontSize}"></div>
        <div class="field">
          <label>太さ</label>
          <select id="txt-weight">
            <option value="400" ${obj.fontWeight === '400' ? 'selected' : ''}>標準 (400)</option>
            <option value="700" ${obj.fontWeight === '700' ? 'selected' : ''}>太字 (700)</option>
            <option value="900" ${obj.fontWeight === '900' ? 'selected' : ''}>極太 (900)</option>
          </select>
        </div>
      </div>
      <div class="field-row">
        <div class="field"><label>文字間隔 (px)</label><input type="number" id="txt-ls" value="${obj.letterSpacing || 0}"></div>
        <div class="field"><label>行間</label><input type="number" id="txt-lh" step="0.05" value="${obj.lineHeight || 1.25}"></div>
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
            <option value="top" ${curValign === 'top' ? 'selected' : ''}>上揃え</option>
            <option value="middle" ${curValign === 'middle' ? 'selected' : ''}>上下中央</option>
            <option value="bottom" ${curValign === 'bottom' ? 'selected' : ''}>下揃え</option>
          </select>
        </div>
      </div>
      <div class="field-row">
        <div class="field"><label>文字色</label><input type="color" id="txt-color" value="${obj.color}"></div>
        <div class="field"><label>フチ色</label><input type="color" id="txt-sc" value="${obj.strokeColor}"></div>
      </div>
      <div class="field-row">
        <div class="field"><label>フチ太さ</label><input type="number" id="txt-sw" min="0" max="40" value="${obj.strokeWidth}"></div>
        <div class="field">
          <label>背景色</label>
          <div style="display:flex; gap:4px; align-items:center;">
            <button type="button" class="btn btn-sm ${hasBg ? 'btn-primary' : ''}" id="txt-bg-toggle" style="white-space:nowrap;">${hasBg ? 'ON' : 'OFF'}</button>
            <input type="color" id="txt-bg" value="${bgVal}" title="背景色を選択（選ぶと自動でON）">
          </div>
        </div>
      </div>
      ${hasBg ? `
      <div class="field-row">
        <div class="field"><label>背景角丸 (px)</label><input type="number" id="txt-bg-rad" min="0" max="200" value="${obj.bgRadius || 0}"></div>
        <div class="field"><label>背景余白 (px)</label><input type="number" id="txt-bg-pad" min="0" max="100" value="${obj.bgPadding ?? 12}"></div>
      </div>
      ` : ''}
      <div class="field" style="border-top:1px solid var(--border); padding-top:8px;">
        <label>テキストシャドウ（プリセット）</label>
        <div style="display:flex; gap:4px; flex-wrap:wrap;">
          ${shadowBtnsHtml}
        </div>
      </div>
    `;

    const txtVal = container.querySelector('#txt-val');
    txtVal.value = obj.text || '';
    txtVal.addEventListener('input', () => {
      obj.text = txtVal.value;
      if (api.autoAdjustTextHeight) api.autoAdjustTextHeight(obj, false);
      else api.render();
    });
    txtVal.addEventListener('change', () => { api.pushHistory(); api.updateAllUI(); });

    const fontEl = container.querySelector('#txt-font');
    fontEl.addEventListener('change', () => {
      obj.fontFamily = fontEl.value;
      const match = fonts.find(f => f.family === obj.fontFamily);
      if (match) obj.fontWeight = match.weight;
      if (api.loadGoogleFont) api.loadGoogleFont(obj.fontFamily);
      api.pushHistory();
      api.updateAllUI();
      if (document.fonts) {
        document.fonts.load(`${obj.fontWeight} ${obj.fontSize}px ${obj.fontFamily}`).then(() => api.render());
      }
    });

    const bgEl = container.querySelector('#txt-bg');
    const bgToggleBtn = container.querySelector('#txt-bg-toggle');
    bgEl.addEventListener('input', () => {
      obj.bgColor = bgEl.value;
      obj.lastBgColor = bgEl.value;
      if (obj.bgPadding === undefined) obj.bgPadding = 12;
      bgToggleBtn.textContent = 'ON';
      bgToggleBtn.classList.add('btn-primary');
      api.render();
    });
    bgEl.addEventListener('change', () => {
      obj.bgColor = bgEl.value;
      obj.lastBgColor = bgEl.value;
      api.pushHistory();
      api.updateAllUI();
    });
    bgToggleBtn.onclick = () => {
      if (obj.bgColor && obj.bgColor !== 'transparent') {
        obj.lastBgColor = obj.bgColor;
        obj.bgColor = 'transparent';
      } else {
        obj.bgColor = bgEl.value || obj.lastBgColor || '#fde047';
        obj.lastBgColor = obj.bgColor;
        if (obj.bgPadding === undefined) obj.bgPadding = 12;
      }
      api.pushHistory();
      api.updateAllUI();
    };

    container.querySelectorAll('[data-shadow-preset]').forEach(btn => {
      btn.onclick = () => {
        const p = presets[btn.dataset.shadowPreset];
        if (!p) return;
        obj.shadowBlur = p.shadowBlur;
        obj.shadowX = p.shadowX;
        obj.shadowY = p.shadowY;
        obj.shadowColor = p.shadowColor;
        api.pushHistory();
        api.updateAllUI();
      };
    });

    const bind = (sel, key, num = false, adjustH = false) => {
      const el = container.querySelector(sel);
      if (!el) return;
      el.addEventListener('input', () => {
        obj[key] = num ? Number(el.value) : el.value;
        if (adjustH && api.autoAdjustTextHeight) api.autoAdjustTextHeight(obj, false);
        else api.render();
      });
      el.addEventListener('change', () => { api.pushHistory(); api.renderContextBar(); });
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
    bind('#txt-bg-rad', 'bgRadius', true);
    bind('#txt-bg-pad', 'bgPadding', true, true);
  }
});
