/**
 * 図形・帯レイヤープラグイン（四角・角丸・楕円・三角・ひし形・星・六角形・矢印 / 塗りなし・不透明度対応）
 */
ThumbStudio.registerPlugin({
  id: 'v2-shape-layer',
  name: '図形',
  objectType: 'shape',
  layerIcon: '<i class="fa-solid fa-shapes"></i>',

  toolButton: {
    icon: '<i class="fa-solid fa-shapes"></i>',
    label: '図形',
    title: '四角・円・三角・星・矢印などの図形を追加',
    onClick(api) {
      api.addObject({
        type: 'shape',
        name: '図形・帯',
        shapeType: 'rect',
        x: Math.round(api.state.width * 0.1),
        y: Math.round(api.state.height * 0.75),
        w: Math.round(api.state.width * 0.8),
        h: 140,
        fill: '#1e293b',
        stroke: '#000000',
        strokeWidth: 0,
        radius: 0
      });
    }
  },

  renderObject(ctx, obj) {
    const { x, y, w, h } = obj;
    const cx = x + w / 2;
    const cy = y + h / 2;
    const type = obj.shapeType || 'rect';

    ctx.beginPath();

    if (type === 'ellipse') {
      ctx.ellipse(cx, cy, Math.max(1, w / 2), Math.max(1, h / 2), 0, 0, Math.PI * 2);
    } else if (type === 'triangle') {
      ctx.moveTo(cx, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
    } else if (type === 'diamond') {
      ctx.moveTo(cx, y);
      ctx.lineTo(x + w, cy);
      ctx.lineTo(cx, y + h);
      ctx.lineTo(x, cy);
      ctx.closePath();
    } else if (type === 'star') {
      const spikes = 5;
      const outerR = Math.min(w, h) / 2;
      const innerR = outerR * 0.45;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const angle = (i * Math.PI) / spikes - Math.PI / 2;
        const px = cx + Math.cos(angle) * r;
        const py = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (type === 'hexagon') {
      const rx = w / 2;
      const ry = h / 2;
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3 - Math.PI / 2;
        const px = cx + Math.cos(angle) * rx;
        const py = cy + Math.sin(angle) * ry;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (type === 'arrow') {
      const headX = x + w * 0.58;
      const shaftTop = y + h * 0.27;
      const shaftBottom = y + h * 0.73;
      ctx.moveTo(x, shaftTop);
      ctx.lineTo(headX, shaftTop);
      ctx.lineTo(headX, y);
      ctx.lineTo(x + w, cy);
      ctx.lineTo(headX, y + h);
      ctx.lineTo(headX, shaftBottom);
      ctx.lineTo(x, shaftBottom);
      ctx.closePath();
    } else {
      const r = Math.min(obj.radius || 0, w / 2, h / 2);
      if (r > 0 && ctx.roundRect) {
        ctx.roundRect(x, y, w, h, r);
      } else {
        ctx.rect(x, y, w, h);
      }
    }

    if (obj.fill && obj.fill !== 'transparent') {
      ctx.fillStyle = obj.fill;
      ctx.fill();
    }
    if (obj.strokeWidth > 0) {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = obj.stroke || '#000000';
      ctx.lineWidth = obj.strokeWidth;
      ctx.stroke();
    }
  },

  renderContextBar(bar, obj, api) {
    const isTransparent = !obj.fill || obj.fill === 'transparent';
    const fillVal = isTransparent ? '#1e293b' : obj.fill;
    const opPct = Math.round((obj.opacity ?? 1) * 100);
    const st = obj.shapeType || 'rect';

    const shapeOptions = [
      { v: 'rect',     l: '長方形・帯' },
      { v: 'ellipse',  l: '円・楕円' },
      { v: 'triangle', l: '三角形 (△)' },
      { v: 'diamond',  l: 'ひし形 (◇)' },
      { v: 'star',     l: '星 (★)' },
      { v: 'hexagon',  l: '六角形 (⬡)' },
      { v: 'arrow',    l: '矢印 (→)' }
    ].map(o => `<option value="${o.v}" ${st === o.v ? 'selected' : ''}>${o.l}</option>`).join('');

    bar.innerHTML = `
      <div class="ctx-group">
        <select id="ctx-s-type" style="width:105px; font-size:11px;" title="図形の形状">
          ${shapeOptions}
        </select>
      </div>
      <div class="ctx-group">
        <span class="ctx-label">塗り</span>
        <input type="color" id="ctx-s-fill" value="${fillVal}" style="width:30px; height:24px; opacity:${isTransparent ? 0.35 : 1};" title="塗り色を選択">
        <button class="btn btn-sm ${isTransparent ? 'btn-primary' : ''}" id="ctx-s-none" title="塗りを透明（なし）にする">なし</button>
      </div>
      <div class="ctx-group">
        <span class="ctx-label">枠線</span>
        <input type="color" id="ctx-s-str" value="${obj.stroke || '#000000'}" style="width:30px; height:24px;">
        <input type="number" id="ctx-s-sw" min="0" max="50" value="${obj.strokeWidth || 0}" style="width:44px;">
      </div>
      <div class="ctx-group">
        <span class="ctx-label">角丸</span>
        <input type="number" id="ctx-s-rad" min="0" value="${obj.radius || 0}" style="width:48px;">
      </div>
      <div class="ctx-group">
        <span class="ctx-label">不透明度</span>
        <input type="range" id="ctx-s-op" min="0" max="100" value="${opPct}" style="width:72px;">
        <span id="ctx-s-op-val" style="font-size:11px; color:var(--text-muted); min-width:32px;">${opPct}%</span>
      </div>
    `;

    const typeEl = bar.querySelector('#ctx-s-type');
    typeEl.addEventListener('change', () => {
      obj.shapeType = typeEl.value;
      api.pushHistory();
      api.updateAllUI();
    });

    const fillEl = bar.querySelector('#ctx-s-fill');
    const noneBtn = bar.querySelector('#ctx-s-none');

    fillEl.addEventListener('input', () => {
      obj.fill = fillEl.value;
      fillEl.style.opacity = '1';
      noneBtn.classList.remove('btn-primary');
      api.render();
    });
    fillEl.addEventListener('change', () => {
      api.pushHistory();
      api.renderProperties();
    });

    noneBtn.onclick = () => {
      if (obj.fill === 'transparent') {
        obj.fill = fillEl.value;
      } else {
        obj.fill = 'transparent';
        if (!obj.strokeWidth) obj.strokeWidth = 2;
      }
      api.pushHistory();
      api.updateAllUI();
    };

    const opEl = bar.querySelector('#ctx-s-op');
    const opValEl = bar.querySelector('#ctx-s-op-val');
    opEl.addEventListener('input', () => {
      const pct = Number(opEl.value);
      obj.opacity = pct / 100;
      opValEl.textContent = pct + '%';
      api.render();
    });
    opEl.addEventListener('change', () => {
      api.pushHistory();
      api.renderProperties();
    });

    const bind = (sel, key, num = false) => {
      const el = bar.querySelector(sel);
      el.addEventListener('input', () => { obj[key] = num ? Number(el.value) : el.value; api.render(); });
      el.addEventListener('change', () => { api.pushHistory(); api.renderProperties(); });
    };
    bind('#ctx-s-str', 'stroke');
    bind('#ctx-s-sw', 'strokeWidth', true);
    bind('#ctx-s-rad', 'radius', true);
  },

  renderProperties(container, obj, api) {
    const isTransparent = !obj.fill || obj.fill === 'transparent';
    const fillVal = isTransparent ? '#1e293b' : obj.fill;
    const st = obj.shapeType || 'rect';

    container.innerHTML = `
      <div class="field-row">
        <div class="field"><label>形状</label>
          <select id="shp-type">
            <option value="rect" ${st==='rect'?'selected':''}>長方形・帯</option>
            <option value="ellipse" ${st==='ellipse'?'selected':''}>円・楕円</option>
            <option value="triangle" ${st==='triangle'?'selected':''}>三角形 (△)</option>
            <option value="diamond" ${st==='diamond'?'selected':''}>ひし形 (◇)</option>
            <option value="star" ${st==='star'?'selected':''}>星 (★)</option>
            <option value="hexagon" ${st==='hexagon'?'selected':''}>六角形 (⬡)</option>
            <option value="arrow" ${st==='arrow'?'selected':''}>矢印 (→)</option>
          </select>
        </div>
        <div class="field"><label>角丸 (px)</label><input type="number" id="shp-rad" min="0" value="${obj.radius || 0}"></div>
      </div>
      <div class="field-row">
        <div class="field">
          <label>塗り色</label>
          <div style="display:flex; gap:4px; align-items:center;">
            <input type="color" id="shp-fill" value="${fillVal}" style="opacity:${isTransparent ? 0.35 : 1};">
            <button class="btn btn-sm ${isTransparent ? 'btn-primary' : ''}" id="shp-fill-none" style="white-space:nowrap;">なし</button>
          </div>
        </div>
        <div class="field"><label>枠線色</label><input type="color" id="shp-stroke" value="${obj.stroke || '#000000'}"></div>
      </div>
      <div class="field"><label>枠線の太さ (px)</label><input type="number" id="shp-sw" min="0" max="50" value="${obj.strokeWidth || 0}"></div>
    `;

    const fillEl = container.querySelector('#shp-fill');
    const noneBtn = container.querySelector('#shp-fill-none');

    fillEl.addEventListener('input', () => {
      obj.fill = fillEl.value;
      fillEl.style.opacity = '1';
      noneBtn.classList.remove('btn-primary');
      api.render();
    });
    fillEl.addEventListener('change', () => {
      api.pushHistory();
      api.renderContextBar();
    });

    noneBtn.onclick = () => {
      if (obj.fill === 'transparent') {
        obj.fill = fillEl.value;
      } else {
        obj.fill = 'transparent';
        if (!obj.strokeWidth) obj.strokeWidth = 2;
      }
      api.pushHistory();
      api.updateAllUI();
    };

    const bind = (sel, key, num = false) => {
      const el = container.querySelector(sel);
      el.addEventListener('input', () => { obj[key] = num ? Number(el.value) : el.value; api.render(); });
      el.addEventListener('change', () => { api.pushHistory(); api.renderContextBar(); });
    };
    bind('#shp-type', 'shapeType');
    bind('#shp-rad', 'radius', true);
    bind('#shp-stroke', 'stroke');
    bind('#shp-sw', 'strokeWidth', true);
  }
});
