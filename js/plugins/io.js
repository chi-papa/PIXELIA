/**
 * プロジェクトJSON保存／読み込み ＋ PNG/JPEG書き出しプラグイン（PIXELIA）
 * - 書き出しモーダル（ファイル名指定・自動連番・倍率/サイズ変更・JPG品質調整）
 * - プロジェクト名の記憶＆JSON読込時の自動反映
 * - ショートカット：Ctrl+S（JSON保存） / Ctrl+Shift+E（画像書き出し）
 */
(() => {
  // ベース名ごとの連番カウンター（例: banner -> banner(1) -> banner(2)）
  const exportCounters = new Map();

  function sanitizeFileName(name, fallback = 'pixelia_design') {
    const cleaned = String(name || '')
      .trim()
      .replace(/[\\/:*?"<>|]/g, '_')
      .replace(/\.+$/, '');
    return cleaned || fallback;
  }

  function getBaseProjectName(api) {
    if (!api.state.projectName) {
      api.state.projectName = 'pixelia_design';
    }
    return api.state.projectName;
  }

  function getSuggestedExportName(api, useSequence = true) {
    const base = sanitizeFileName(getBaseProjectName(api));
    if (!useSequence) return base;
    const count = exportCounters.get(base) || 0;
    return count === 0 ? base : `${base}(${count})`;
  }

  function bumpExportCounter(baseName) {
    const base = sanitizeFileName(baseName);
    exportCounters.set(base, (exportCounters.get(base) || 0) + 1);
  }

  function triggerDownload(url, filename) {
    const a = document.createElement('a');
    a.download = filename;
    a.href = url;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function saveProjectJSON(api) {
    const current = getBaseProjectName(api);
    const inputName = prompt('保存するプロジェクト名を入力してください（.json は自動付与）', current);
    if (inputName === null) return;

    const base = sanitizeFileName(inputName, current);
    api.state.projectName = base;

    const cleanObjects = api.state.objects.map(o => {
      const copy = { ...o };
      delete copy.imgElement;
      return copy;
    });

    const payload = {
      app: 'PIXELIA',
      version: '2.0',
      projectName: base,
      width: api.state.width,
      height: api.state.height,
      bgColor: api.state.bgColor,
      objects: cleanObjects
    };

    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `${base}.json`);
    URL.revokeObjectURL(url);
  }

  // core.js が高解像度opts対応済みならそのまま、未対応ならオフスクリーンでリサイズして出力
  function runExportImage(api, { mime, ext, quality, targetW, targetH, fileName, baseForSeq }) {
    const rawDataUrl = api.exportDataURL(mime, quality, { width: targetW, height: targetH });
    const finalName = `${sanitizeFileName(fileName)}.${ext}`;

    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth === targetW && img.naturalHeight === targetH) {
        triggerDownload(rawDataUrl, finalName);
      } else {
        // core.js 未更新時のフォールバックリサイズ
        const off = document.createElement('canvas');
        off.width = targetW;
        off.height = targetH;
        const octx = off.getContext('2d');
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = 'high';
        if (mime === 'image/jpeg' && api.state.bgColor === 'transparent') {
          octx.fillStyle = '#ffffff';
          octx.fillRect(0, 0, targetW, targetH);
        }
        octx.drawImage(img, 0, 0, targetW, targetH);
        triggerDownload(off.toDataURL(mime, quality), finalName);
      }
      bumpExportCounter(baseForSeq);
    };
    img.onerror = () => {
      triggerDownload(rawDataUrl, finalName);
      bumpExportCounter(baseForSeq);
    };
    img.src = rawDataUrl;
  }

  // 書き出し設定モーダル
  function openExportModal(api, defaultFormat = 'png') {
    const existing = document.getElementById('pixelia-export-modal');
    if (existing) existing.remove();

    const srcW = Math.max(1, Math.round(api.state.width || 500));
    const srcH = Math.max(1, Math.round(api.state.height || 500));
    const aspect = srcW / srcH;

    let format = defaultFormat === 'jpg' ? 'jpg' : 'png';
    let scale = 1;
    let useSeq = true;

    const overlay = document.createElement('div');
    overlay.id = 'pixelia-export-modal';
    overlay.style.cssText = `
      position: fixed; inset: 0; z-index: 9500;
      background: rgba(15, 23, 42, 0.72); backdrop-filter: blur(4px);
      display: flex; align-items: center; justify-content: center; padding: 16px;
    `;

    overlay.innerHTML = `
      <div style="
        width: 100%; max-width: 420px; background: var(--bg-panel, #1e2128);
        border: 1px solid var(--border, #343a46); border-radius: 10px;
        box-shadow: 0 18px 44px rgba(0,0,0,0.55); color: var(--text-main, #f1f5f9);
        padding: 18px; display: flex; flex-direction: column; gap: 14px;
      ">
        <div style="display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid var(--border, #343a46); padding-bottom:10px;">
          <div style="font-size:14px; font-weight:700; display:flex; align-items:center; gap:8px;">
            <i class="fa-solid fa-download" style="color:var(--accent, #4f8cff);"></i>
            <span>画像を書き出し</span>
          </div>
          <button type="button" class="btn btn-sm" id="exp-close" title="閉じる">✕</button>
        </div>

        <!-- ファイル名 -->
        <div class="field" style="gap:6px;">
          <div style="display:flex; align-items:center; justify-content:space-between;">
            <label style="margin:0;">ファイル名</label>
            <label style="display:inline-flex; align-items:center; gap:4px; font-size:11px; color:var(--text-muted, #94a3b8); cursor:pointer; margin:0;">
              <input type="checkbox" id="exp-auto-seq" checked style="width:auto; margin:0;">
              自動連番 (1), (2)...
            </label>
          </div>
          <div style="display:flex; align-items:center; gap:6px;">
            <input type="text" id="exp-filename" value="" placeholder="ファイル名を入力" style="flex:1;">
            <span id="exp-ext-label" style="font-size:12px; color:var(--text-muted, #94a3b8); min-width:34px;">.${format}</span>
          </div>
        </div>

        <!-- 形式・品質 -->
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px;">
          <div class="field">
            <label>形式</label>
            <div style="display:flex; gap:4px;">
              <button type="button" class="btn btn-sm" data-exp-fmt="png" style="flex:1;">PNG</button>
              <button type="button" class="btn btn-sm" data-exp-fmt="jpg" style="flex:1;">JPG</button>
            </div>
          </div>
          <div class="field" id="exp-quality-wrap">
            <label>JPG品質 (<span id="exp-quality-val">92</span>%)</label>
            <input type="range" id="exp-quality" min="50" max="100" value="92">
          </div>
        </div>

        <!-- 出力サイズ（倍率・px指定） -->
        <div class="field" style="border-top:1px solid var(--border, #343a46); padding-top:10px; gap:8px;">
          <div style="display:flex; align-items:center; justify-content:space-between;">
            <label style="margin:0;">出力サイズ（レイアウト維持）</label>
            <span style="font-size:11px; color:var(--text-muted, #94a3b8);">元: ${srcW} × ${srcH} px</span>
          </div>
          <div style="display:flex; gap:4px;" id="exp-scales">
            <button type="button" class="btn btn-sm" data-scale="0.5" style="flex:1;">0.5x</button>
            <button type="button" class="btn btn-sm" data-scale="1" style="flex:1;">1x</button>
            <button type="button" class="btn btn-sm" data-scale="2" style="flex:1;">2x</button>
            <button type="button" class="btn btn-sm" data-scale="3" style="flex:1;">3x</button>
            <button type="button" class="btn btn-sm" data-scale="4" style="flex:1;">4x</button>
          </div>
          <div class="field-row" style="align-items:center;">
            <div class="field"><label>出力幅 (px)</label><input type="number" id="exp-w" min="16" max="8000" value="${srcW}"></div>
            <div style="padding-top:14px; color:var(--text-muted, #94a3b8); font-size:12px;">×</div>
            <div class="field"><label>出力高さ (px)</label><input type="number" id="exp-h" min="16" max="8000" value="${srcH}"></div>
          </div>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:8px; border-top:1px solid var(--border, #343a46); padding-top:12px;">
          <button type="button" class="btn" id="exp-cancel">キャンセル</button>
          <button type="button" class="btn btn-primary" id="exp-submit">
            <i class="fa-solid fa-download"></i> 書き出す
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const nameEl = overlay.querySelector('#exp-filename');
    const seqEl = overlay.querySelector('#exp-auto-seq');
    const extLabel = overlay.querySelector('#exp-ext-label');
    const qualWrap = overlay.querySelector('#exp-quality-wrap');
    const qualEl = overlay.querySelector('#exp-quality');
    const qualVal = overlay.querySelector('#exp-quality-val');
    const wEl = overlay.querySelector('#exp-w');
    const hEl = overlay.querySelector('#exp-h');

    function syncFormatUI() {
      overlay.querySelectorAll('[data-exp-fmt]').forEach(btn => {
        btn.classList.toggle('btn-primary', btn.dataset.expFmt === format);
      });
      extLabel.textContent = `.${format}`;
      qualWrap.style.opacity = format === 'jpg' ? '1' : '0.35';
      qualEl.disabled = format !== 'jpg';
    }

    function syncScaleButtons(activeScale) {
      overlay.querySelectorAll('[data-scale]').forEach(btn => {
        const s = Number(btn.dataset.scale);
        btn.classList.toggle('btn-primary', activeScale !== null && Math.abs(s - activeScale) < 0.001);
      });
    }

    function applyScale(s) {
      scale = s;
      wEl.value = Math.max(16, Math.round(srcW * s));
      hEl.value = Math.max(16, Math.round(srcH * s));
      syncScaleButtons(s);
    }

    nameEl.value = getSuggestedExportName(api, useSeq);

    seqEl.addEventListener('change', () => {
      useSeq = seqEl.checked;
      nameEl.value = getSuggestedExportName(api, useSeq);
    });

    overlay.querySelectorAll('[data-exp-fmt]').forEach(btn => {
      btn.onclick = () => {
        format = btn.dataset.expFmt;
        syncFormatUI();
      };
    });

    qualEl.addEventListener('input', () => {
      qualVal.textContent = qualEl.value;
    });

    overlay.querySelectorAll('[data-scale]').forEach(btn => {
      btn.onclick = () => applyScale(Number(btn.dataset.scale));
    });

    wEl.addEventListener('input', () => {
      const w = Number(wEl.value);
      if (w > 0) {
        hEl.value = Math.max(16, Math.round(w / aspect));
        syncScaleButtons(w / srcW);
      }
    });

    hEl.addEventListener('input', () => {
      const h = Number(hEl.value);
      if (h > 0) {
        wEl.value = Math.max(16, Math.round(h * aspect));
        syncScaleButtons(h / srcH);
      }
    });

    function close() {
      window.removeEventListener('keydown', onModalKey);
      overlay.remove();
    }

    function submit() {
      const targetW = Math.min(8000, Math.max(16, Math.round(Number(wEl.value) || srcW)));
      const targetH = Math.min(8000, Math.max(16, Math.round(Number(hEl.value) || srcH)));
      const rawInput = nameEl.value.trim();
      const baseWithoutSeq = rawInput.replace(/\(\d+\)$/, '').trim() || getBaseProjectName(api);

      // ユーザーが別のベース名を入力した場合は現在のプロジェクト名として記憶
      if (rawInput && baseWithoutSeq !== getBaseProjectName(api)) {
        api.state.projectName = sanitizeFileName(baseWithoutSeq);
      }

      const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
      const ext = format === 'jpg' ? 'jpg' : 'png';
      const quality = Math.min(1, Math.max(0.5, Number(qualEl.value) / 100));

      close();
      runExportImage(api, {
        mime,
        ext,
        quality,
        targetW,
        targetH,
        fileName: rawInput || getSuggestedExportName(api, useSeq),
        baseForSeq: api.state.projectName
      });
    }

    function onModalKey(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      } else if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        submit();
      }
    }

    overlay.querySelector('#exp-close').onclick = close;
    overlay.querySelector('#exp-cancel').onclick = close;
    overlay.querySelector('#exp-submit').onclick = submit;
    overlay.addEventListener('mousedown', (e) => {
      if (e.target === overlay) close();
    });
    window.addEventListener('keydown', onModalKey);

    syncFormatUI();
    applyScale(1);

    // すぐファイル名変更・Enter確定できるようフォーカス＆全選択
    setTimeout(() => {
      nameEl.focus();
      nameEl.select();
    }, 0);
  }

  ThumbStudio.registerPlugin({
    id: 'v2-project-io',
    name: 'プロジェクト読込',
    init(api) {
      if (!api.state.projectName) {
        api.state.projectName = 'pixelia_design';
      }

      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = '.json,application/json';
      fileInput.id = 'v2-json-loader';
      fileInput.style.display = 'none';
      document.body.appendChild(fileInput);

      fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          try {
            const data = JSON.parse(ev.target.result);
            if (!data || !Array.isArray(data.objects)) throw new Error('Invalid format');
            api.state.width = data.width || 500;
            api.state.height = data.height || 500;
            api.state.bgColor = data.bgColor ?? '#ffffff';
            api.state.objects = data.objects;
            api.state.selectedIds = [];
            api.state.projectName = sanitizeFileName(
              data.projectName || file.name.replace(/\.json$/i, ''),
              'pixelia_design'
            );

            api.setArtboard(api.state.width, api.state.height, api.state.bgColor);
            if (api.syncCanvasUI) {
              api.syncCanvasUI();
            } else {
              const cvW = document.getElementById('cv-w');
              const cvH = document.getElementById('cv-h');
              const cvBg = document.getElementById('cv-bg');
              if (cvW) cvW.value = api.state.width;
              if (cvH) cvH.value = api.state.height;
              if (cvBg && api.state.bgColor !== 'transparent') cvBg.value = api.state.bgColor;
            }
          } catch (err) {
            alert('プロジェクトファイルの読み込みに失敗しました。');
          }
        };
        reader.readAsText(file);
        fileInput.value = '';
      });

      // ショートカット：Ctrl+S（JSON保存） / Ctrl+Shift+E（画像書出モーダル）
      window.addEventListener('keydown', (e) => {
        if (document.getElementById('pixelia-export-modal')) return;
        if (!(e.ctrlKey || e.metaKey)) return;
        const k = e.key.toLowerCase();
        if (k === 's') {
          e.preventDefault();
          saveProjectJSON(api);
        } else if (e.shiftKey && k === 'e') {
          e.preventDefault();
          openExportModal(api, 'png');
        }
      });
    },
    headerButton: {
      label: '<i class="fa-regular fa-folder-open"></i> 読込',
      primary: false,
      onClick() {
        document.getElementById('v2-json-loader').click();
      }
    }
  });

  ThumbStudio.registerPlugin({
    id: 'v2-project-save',
    name: 'プロジェクト保存',
    headerButton: {
      label: '<i class="fa-regular fa-floppy-disk"></i> 保存',
      primary: false,
      onClick: (api) => saveProjectJSON(api)
    }
  });

  ThumbStudio.registerPlugin({
    id: 'v2-export-png',
    name: 'PNG書出',
    headerButton: {
      label: '<i class="fa-solid fa-download"></i> PNG',
      primary: true,
      onClick: (api) => openExportModal(api, 'png')
    }
  });

  ThumbStudio.registerPlugin({
    id: 'v2-export-jpg',
    name: 'JPG書出',
    headerButton: {
      label: '<i class="fa-solid fa-download"></i> JPG',
      primary: false,
      onClick: (api) => openExportModal(api, 'jpg')
    }
  });
})();
