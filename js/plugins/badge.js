/**
 * バッジ・スタンプ装飾プラグイン（PIXELIA用・ダブルクリック直接編集対応版）
 * - 円形スタンプ / 角丸ピル型タグ / 左上コーナー三角の3形状に対応
 * - キャンバス上のダブルクリックでテキストを直接編集可能
 */
ThumbStudio.registerPlugin({
  id: 'v2-badge-layer',
  name: 'スタンプ',
  objectType: 'badge',
  layerIcon: '<i class="fa-solid fa-certificate"></i>',

  toolButton: {
    icon: '<i class="fa-solid fa-certificate"></i>',
    label: 'スタンプ',
    title: '訴求スタンプ・バッジを追加（ダブルクリックで文字編集）',
    onClick(api) {
      const size = 220;
      api.addObject({
        type: 'badge',
        name: '訴求スタンプ',
        style: 'circle', // 'circle' | 'pill' | 'corner'
        text: '今だけ\n限定!',
        x: Math.round((api.state.width - size) / 2),
        y: Math.round((api.state.height - size) / 2),
        w: size,
        h: size,
        fontSize: 42,
        bgColor: '#d92d20',
        textColor: '#ffffff',
        borderColor: '#ffffff',
        borderWidth: 6
      });
    }
  },

  onDoubleClick(obj, api) {
    const editor = document.getElementById('inline-editor');
    if (!editor) return;
    const pt = api.worldToScreen(obj.x, obj.y);
    const zoom = api.state.zoom || 1;
    const w = Math.max(180, Math.round(obj.w * zoom));
    const h = Math.max(80, Math.round(obj.h * zoom));

    editor.value = obj.text || '';
    editor.style.left = Math.round(pt.x) + 'px';
    editor.style.top = Math.round(pt.y) + 'px';
    editor.style.width = w + 'px';
    editor.style.height = h + 'px';
    editor.style.fontSize = Math.max(14, Math.round((obj.fontSize || 36) * zoom * 0.65)) + 'px';
    editor.style.fontFamily = '"Noto Sans JP", sans-serif';
    editor.style.fontWeight = '700';
    editor.style.lineHeight = '1.3';
    editor.style.letterSpacing = '0px';
    editor.style.textAlign = 'center';
    editor.style.color = '#ffffff';
    editor.style.background = 'rgba(20, 22, 27, 0.92)';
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
    const { x, y, w, h } = obj;
    const style = obj.style || 'circle';
    const bw = obj.borderWidth || 0;

    ctx.save();
    ctx.beginPath();

    if (style === 'circle') {
      ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (style === 'pill') {
      const r = Math.min(w, h) / 2;
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
      else ctx.rect(x, y, w, h);
    } else if (style === 'corner') {
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x, y + h);
      ctx.closePath();
    }

    ctx.fillStyle = obj.bgColor || '#d92d20';
    ctx.fill();

    if (bw > 0) {
      ctx.strokeStyle = obj.borderColor || '#ffffff';
      ctx.lineWidth = bw;
      ctx.stroke();
    }

    // テキスト描画
    const lines = String(obj.text || '').split('\n');
    const fs = obj.fontSize || 36;
    const lh = fs * 1.2;
    ctx.font = `700 ${fs}px "Noto Sans JP", sans-serif`;
    ctx.fillStyle = obj.textColor || '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (style === 'corner') {
      ctx.translate(x + w * 0.34, y + h * 0.34);
      ctx.rotate(-Math.PI / 4);
      const startY = -((lines.length - 1) * lh) / 2;
      lines.forEach((line, i) => ctx.fillText(line, 0, startY + i * lh));
    } else {
      const cx = x + w / 2;
      const cy = y + h / 2;
      const startY = cy - ((lines.length - 1) * lh) / 2;
      lines.forEach((line, i) => ctx.fillText(line, cx, startY + i * lh));
    }

    ctx.restore();
  },

  renderContextBar(bar, obj, api) {
    bar.innerHTML = `
      <div class="ctx-group">
        <select id="ctx-b-style" style="width:120px; font-size:11px;">
          <option value="circle" ${obj.style === 'circle' ? 'selected' : ''}>円形スタンプ</option>
          <option value="pill" ${obj.style === 'pill' ? 'selected' : ''}>角丸ピル型タグ</option>
          <option value="corner" ${obj.style === 'corner' ? 'selected' : ''}>左上コーナー三角</option>
        </select>
        <input type="number" id="ctx-b-fs" value="${obj.fontSize || 36}" style="width:52px;" title="文字サイズ">
      </div>
      <div class="ctx-group">
        <span class="ctx-label">背景</span>
        <input type="color" id="ctx-b-bg" value="${obj.bgColor || '#d92d20'}" style="width:28px; height:24px;">
        <span class="ctx-label">文字</span>
        <input type="color" id="ctx-b-tc" value="${obj.textColor || '#ffffff'}" style="width:28px; height:24px;">
        <span class="ctx-label">枠線</span>
        <input type="color" id="ctx-b-bc" value="${obj.borderColor || '#ffffff'}" style="width:28px; height:24px;">
        <input type="number" id="ctx-b-bw" min="0" max="30" value="${obj.borderWidth || 0}" style="width:42px;">
      </div>
    `;

    const bind = (sel, key, num = false) => {
      const el = bar.querySelector(sel);
      if (!el) return;
      el.addEventListener('input', () => {
        obj[key] = num ? Number(el.value) : el.value;
        api.render();
      });
      el.addEventListener('change', () => {
        api.pushHistory();
        api.renderProperties();
      });
    };

    bind('#ctx-b-style', 'style');
    bind('#ctx-b-fs', 'fontSize', true);
    bind('#ctx-b-bg', 'bgColor');
    bind('#ctx-b-tc', 'textColor');
    bind('#ctx-b-bc', 'borderColor');
    bind('#ctx-b-bw', 'borderWidth', true);
  },

  renderProperties(container, obj, api) {
    container.innerHTML = `
      <div class="field">
        <label>バッジ形状</label>
        <select id="bdg-style">
          <option value="circle" ${obj.style === 'circle' ? 'selected' : ''}>円形スタンプ</option>
          <option value="pill" ${obj.style === 'pill' ? 'selected' : ''}>角丸ピル型タグ</option>
          <option value="corner" ${obj.style === 'corner' ? 'selected' : ''}>左上コーナー三角</option>
        </select>
      </div>
      <div class="field">
        <label>テキスト（ダブルクリックで直接編集・改行可）</label>
        <textarea id="bdg-text" rows="2"></textarea>
      </div>
      <div class="field-row">
        <div class="field"><label>文字サイズ</label><input type="number" id="bdg-fs" value="${obj.fontSize || 36}"></div>
        <div class="field"><label>枠線太さ</label><input type="number" id="bdg-bw" min="0" max="30" value="${obj.borderWidth || 0}"></div>
      </div>
      <div class="field-row">
        <div class="field"><label>背景色</label><input type="color" id="bdg-bg" value="${obj.bgColor || '#d92d20'}"></div>
        <div class="field"><label>文字色</label><input type="color" id="bdg-tc" value="${obj.textColor || '#ffffff'}"></div>
      </div>
      <div class="field">
        <label>枠線色</label>
        <input type="color" id="bdg-bc" value="${obj.borderColor || '#ffffff'}">
      </div>
    `;

    container.querySelector('#bdg-text').value = obj.text || '';

    const bind = (sel, key, num = false) => {
      const el = container.querySelector(sel);
      if (!el) return;
      el.addEventListener('input', () => {
        obj[key] = num ? Number(el.value) : el.value;
        api.render();
      });
      el.addEventListener('change', () => {
        api.pushHistory();
        api.renderContextBar();
      });
    };

    bind('#bdg-style', 'style');
    bind('#bdg-text', 'text');
    bind('#bdg-fs', 'fontSize', true);
    bind('#bdg-bw', 'borderWidth', true);
    bind('#bdg-bg', 'bgColor');
    bind('#bdg-tc', 'textColor');
    bind('#bdg-bc', 'borderColor');
  }
});
