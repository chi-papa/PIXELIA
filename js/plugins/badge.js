/**
 * バッジ・ラベル装飾プラグイン
 * - 円形・外周ギザギザ（サンバースト）・ピル型・コーナー三角
 * - ダブルクリックによる直接テキスト編集対応
 */
ThumbStudio.registerPlugin({
  id: 'v2-badge-layer',
  name: 'バッジ',
  objectType: 'badge',
  layerIcon: '<i class="fa-solid fa-certificate"></i>',

  toolButton: {
    icon: '<i class="fa-solid fa-certificate"></i>',
    label: 'バッジ',
    title: '訴求バッジ・スタンプを追加',
    onClick(api) {
      api.addObject({
        type: 'badge',
        name: '訴求バッジ',
        style: 'circle',
        text: '送料無料',
        x: 40,
        y: 40,
        w: 200,
        h: 200,
        bgColor: '#d92d20',
        borderColor: '#ffffff',
        borderWidth: 6,
        textColor: '#ffffff',
        fontSize: 38,
        teeth: 18
      });
    }
  },

  onDoubleClick(obj, api) {
    const editor = document.getElementById('inline-editor');
    if (!editor) return;
    const pt = api.worldToScreen(obj.x, obj.y);
    const zoom = api.state.zoom || 1;
    const w = Math.max(160, Math.round(obj.w * zoom));
    const h = Math.max(72, Math.round(obj.h * zoom));

    editor.value = obj.text || '';
    editor.style.left = Math.round(pt.x) + 'px';
    editor.style.top = Math.round(pt.y) + 'px';
    editor.style.width = w + 'px';
    editor.style.height = h + 'px';
    editor.style.fontSize = Math.max(14, Math.round((obj.fontSize || 36) * zoom * 0.65)) + 'px';
    editor.style.fontFamily = '"Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';
    editor.style.fontWeight = '900';
    editor.style.lineHeight = '1.2';
    editor.style.textAlign = 'center';
    editor.style.color = '#ffffff';
    editor.style.background = 'rgba(15, 23, 42, 0.92)';
    editor.style.padding = '6px';
    editor.style.display = 'block';
    editor.focus();
    editor.select();

    const finish = () => {
      if (editor.style.display === 'none') return;
      obj.text = editor.value;
      editor.style.display = 'none';
      editor.style.color = '';
      editor.style.background = '';
      editor.removeEventListener('blur', finish);
      editor.removeEventListener('keydown', onKey);
      api.pushHistory();
      api.updateAllUI();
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

  renderObject(ctx, obj) {
    const { x, y, w, h, style, bgColor, borderColor, borderWidth, textColor, fontSize, text } = obj;
    const cx = x + w / 2;
    const cy = y + h / 2;

    ctx.beginPath();
    if (style === 'circle') {
      ctx.ellipse(cx, cy, Math.max(1, w / 2), Math.max(1, h / 2), 0, 0, Math.PI * 2);
    } else if (style === 'burst') {
      const teeth = Math.max(8, Math.min(48, Math.round(obj.teeth || 18)));
      const rxOuter = Math.max(1, w / 2);
      const ryOuter = Math.max(1, h / 2);
      const rxInner = rxOuter * 0.86;
      const ryInner = ryOuter * 0.86;
      for (let i = 0; i < teeth * 2; i++) {
        const angle = (i * Math.PI) / teeth - Math.PI / 2;
        const isOuter = i % 2 === 0;
        const px = cx + Math.cos(angle) * (isOuter ? rxOuter : rxInner);
        const py = cy + Math.sin(angle) * (isOuter ? ryOuter : ryInner);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (style === 'pill') {
      ctx.roundRect(x, y, w, h, Math.min(w, h) / 2);
    } else {
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x, y + h);
      ctx.closePath();
    }

    ctx.fillStyle = bgColor || '#d92d20';
    ctx.fill();
    if (borderWidth > 0) {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = borderColor || '#ffffff';
      ctx.lineWidth = borderWidth;
      ctx.stroke();
    }

    const lines = String(text || '').split('\n');
    const lh = (fontSize || 36) * 1.15;
    ctx.font = `900 ${fontSize || 36}px "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif`;
    ctx.fillStyle = textColor || '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (style === 'corner') {
      ctx.translate(x + w * 0.34, y + h * 0.34);
      ctx.rotate(-Math.PI / 4);
      lines.forEach((line, i) => ctx.fillText(line, 0, (i - (lines.length - 1) / 2) * lh));
    } else {
      lines.forEach((line, i) => ctx.fillText(line, cx, cy + (i - (lines.length - 1) / 2) * lh));
    }
  },

  renderContextBar(bar, obj, api) {
    bar.innerHTML = `
      <div class="ctx-group">
        <span class="ctx-label">形状</span>
        <select id="ctx-b-st" style="width:104px;">
          <option value="circle" ${obj.style === 'circle' ? 'selected' : ''}>円形</option>
          <option value="burst" ${obj.style === 'burst' ? 'selected' : ''}>ギザギザ</option>
          <option value="pill" ${obj.style === 'pill' ? 'selected' : ''}>ピル型</option>
          <option value="corner" ${obj.style === 'corner' ? 'selected' : ''}>コーナー</option>
        </select>
      </div>
      <div class="ctx-group">
        <span class="ctx-label">背景</span>
        <input type="color" id="ctx-b-bg" value="${obj.bgColor}" style="width:32px; height:24px;">
        <span class="ctx-label">文字</span>
        <input type="color" id="ctx-b-tc" value="${obj.textColor}" style="width:32px; height:24px;">
        <span class="ctx-label">サイズ</span>
        <input type="number" id="ctx-b-fs" value="${obj.fontSize}" style="width:52px;">
      </div>
    `;

    const stEl = bar.querySelector('#ctx-b-st');
    stEl.addEventListener('change', () => {
      obj.style = stEl.value;
      if (obj.style === 'burst' && !obj.teeth) obj.teeth = 18;
      api.pushHistory();
      api.updateAllUI();
    });

    const bind = (sel, key, num = false) => {
      const el = bar.querySelector(sel);
      el.addEventListener('input', () => { obj[key] = num ? Number(el.value) : el.value; api.render(); });
      el.addEventListener('change', () => { api.pushHistory(); api.renderProperties(); });
    };
    bind('#ctx-b-bg', 'bgColor');
    bind('#ctx-b-tc', 'textColor');
    bind('#ctx-b-fs', 'fontSize', true);
  },

  renderProperties(container, obj, api) {
    const isBurst = obj.style === 'burst';
    container.innerHTML = `
      <div class="field">
        <label>バッジ形状</label>
        <select id="bdg-style">
          <option value="circle" ${obj.style === 'circle' ? 'selected' : ''}>円形スタンプ</option>
          <option value="burst" ${obj.style === 'burst' ? 'selected' : ''}>外周ギザギザスタンプ</option>
          <option value="pill" ${obj.style === 'pill' ? 'selected' : ''}>角丸ピル型タグ</option>
          <option value="corner" ${obj.style === 'corner' ? 'selected' : ''}>左上コーナー三角</option>
        </select>
      </div>
      ${isBurst ? `
      <div class="field">
        <label>ギザ数 (${obj.teeth || 18})</label>
        <input type="range" id="bdg-teeth" min="10" max="36" step="2" value="${obj.teeth || 18}">
      </div>
      ` : ''}
      <div class="field"><label>テキスト（ダブルクリックでも編集可）</label><textarea id="bdg-text" rows="2"></textarea></div>
      <div class="field-row">
        <div class="field"><label>文字サイズ</label><input type="number" id="bdg-fs" value="${obj.fontSize || 36}"></div>
        <div class="field"><label>枠線太さ</label><input type="number" id="bdg-bw" min="0" max="30" value="${obj.borderWidth || 0}"></div>
      </div>
      <div class="field-row">
        <div class="field"><label>背景色</label><input type="color" id="bdg-bg" value="${obj.bgColor}"></div>
        <div class="field"><label>文字色</label><input type="color" id="bdg-tc" value="${obj.textColor}"></div>
      </div>
      <div class="field"><label>枠線色</label><input type="color" id="bdg-bc" value="${obj.borderColor}"></div>
    `;
    container.querySelector('#bdg-text').value = obj.text || '';

    const stEl = container.querySelector('#bdg-style');
    stEl.addEventListener('change', () => {
      obj.style = stEl.value;
      if (obj.style === 'burst' && !obj.teeth) obj.teeth = 18;
      api.pushHistory();
      api.updateAllUI();
    });

    const teethEl = container.querySelector('#bdg-teeth');
    if (teethEl) {
      teethEl.addEventListener('input', () => {
        obj.teeth = Number(teethEl.value);
        const lbl = teethEl.previousElementSibling;
        if (lbl) lbl.textContent = `ギザ数 (${obj.teeth})`;
        api.render();
      });
      teethEl.addEventListener('change', () => api.pushHistory());
    }

    const bind = (sel, key, num = false) => {
      const el = container.querySelector(sel);
      if (!el) return;
      el.addEventListener('input', () => { obj[key] = num ? Number(el.value) : el.value; api.render(); });
      el.addEventListener('change', () => { api.pushHistory(); api.renderContextBar(); });
    };
    bind('#bdg-text', 'text');
    bind('#bdg-fs', 'fontSize', true);
    bind('#bdg-bw', 'borderWidth', true);
    bind('#bdg-bg', 'bgColor');
    bind('#bdg-tc', 'textColor');
    bind('#bdg-bc', 'borderColor');
  }
});
