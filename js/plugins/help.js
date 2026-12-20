/**
 * ショートカット＆機能一覧ヘルプモーダルプラグイン（PIXELIA）
 * - ヘッダー右上にコンパクトな「?」アイコンボタンを配置
 * - ショートカットキー「?」でも開閉可能（入力中は無効）
 * - モーダル表示中は裏側のキャンバスショートカット誤爆を防止
 */
(() => {
  const MODAL_ID = 'pixelia-help-modal';

  const SHORTCUT_GROUPS = [
    {
      title: '編集・履歴',
      items: [
        ['Ctrl + Z', '元に戻す（Undo）'],
        ['Ctrl + Shift + Z / Ctrl + Y', 'やり直す（Redo）'],
        ['Ctrl + C / Ctrl + V', 'コピー ／ 貼り付け'],
        ['Ctrl + F', '同じ位置に貼り付け'],
        ['Ctrl + D', '複製'],
        ['Ctrl + A', '表示中のすべてを選択'],
        ['Delete / Backspace', '選択オブジェクトを削除']
      ]
    },
    {
      title: '移動・変形・レイヤー',
      items: [
        ['Alt + ドラッグ', '複製しながら移動'],
        ['Shift + ドラッグ', '水平・垂直移動 ／ 比率固定リサイズ ／ 15°回転'],
        ['↑ ↓ ← →', '1px 微調整（Shift併用で 10px 移動）'],
        ['Ctrl + G', 'グループ化 ／ グループ解除'],
        ['Ctrl + ] / Ctrl + [', '1つ前面へ ／ 背面へ'],
        ['Ctrl + Shift + ] / [', '最前面へ ／ 最背面へ']
      ]
    },
    {
      title: 'ツール・表示・テキスト',
      items: [
        ['V / H', '選択ツール ／ 手のひら（移動）ツール'],
        ['P', 'パス描画モード（Shift: 45°スナップ / Enter: 確定）'],
        ['Space + ドラッグ', '一時的にキャンバスを移動（パン）'],
        ['Ctrl + ホイール', 'カーソル位置を中心にズーム'],
        ['Ctrl + 0', 'アートボードを画面にフィット'],
        ['ダブルクリック', 'テキストを直接編集（Ctrl+Enter / Esc で確定）']
      ]
    },
    {
      title: 'ファイル・書き出し・ヘルプ',
      items: [
        ['Ctrl + S', 'プロジェクトを JSON 保存'],
        ['Ctrl + Shift + E', '画像書き出し（PNG / JPG・サイズ変更）'],
        ['?', 'このヘルプを開く ／ 閉じる（Esc でも閉じる）']
      ]
    }
  ];

  const FEATURE_GROUPS = [
    {
      icon: 'fa-regular fa-image',
      title: '画像配置・加工',
      desc: 'ドラッグ＆ドロップ配置、比率指定トリミング、手動消しゴム（部分透過）、角丸、写真調整（明るさ・コントラスト・彩度・ぼかし・モノクロ）。'
    },
    {
      icon: 'fa-solid fa-font',
      title: 'テキスト＆フォント',
      desc: 'Google Fonts 対応、自動折り返し、右上追従「フィット」ボタン、フチ文字、縦横揃え、シャドウプリセット5種。'
    },
    {
      icon: 'fa-solid fa-shapes',
      title: '図形・パス・バッジ',
      desc: '基本図形7種、頂点クリックのパス／矢印／多角形描画（角丸・破線対応）、訴求バッジ3種（円形・ピル型・コーナー三角）。'
    },
    {
      icon: 'fa-solid fa-object-group',
      title: '整列・グループ・マスク',
      desc: '複数選択のグループ化、右クリックからのクリッピングマスク作成、6方向整列・等間隔分布、スナップガイド。'
    },
    {
      icon: 'fa-solid fa-ruler-combined',
      title: 'キャンバス・ガイド・アートボード',
      desc: '500×500等のプリセット、縦横比ロック、透過背景、定規（ルーラー）、方眼グリッド（10〜100px）、三分割＆5%セーフエリア、複数アートボード切替。'
    },
    {
      icon: 'fa-solid fa-palette',
      title: 'カラーパレット・保存・書き出し',
      desc: 'ブランドカラー保存、使用中カラー自動抽出、スポイト、自動保存＆履歴復元、ファイル名連番付きの高解像度PNG/JPG書き出し（0.5x〜4x・任意px）。'
    }
  ];

  function renderKbd(keysStr) {
    return keysStr
      .split(' / ')
      .map(combo =>
        combo
          .split(' + ')
          .map(
            k =>
              `<kbd style="display:inline-block; padding:2px 6px; font-size:10px; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; background:var(--bg-app, #14161b); border:1px solid var(--border, #343a46); border-bottom-width:2px; border-radius:4px; color:var(--text-main, #f1f5f9); line-height:1.2;">${k}</kbd>`
          )
          .join('<span style="color:var(--text-muted, #94a3b8); margin:0 2px;">+</span>')
      )
      .join('<span style="color:var(--text-muted, #94a3b8); margin:0 4px;">/</span>');
  }

  function closeHelpModal() {
    const existing = document.getElementById(MODAL_ID);
    if (existing) existing.remove();
    window.removeEventListener('keydown', onModalKeyCapture, true);
  }

  function onModalKeyCapture(e) {
    if (!document.getElementById(MODAL_ID)) return;
    if (e.key === 'Escape' || e.key === '?') {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeHelpModal();
      return;
    }
    // モーダル表示中は裏側のショートカット誤作動を防止
    e.stopPropagation();
  }

  function openHelpModal() {
    if (document.getElementById(MODAL_ID)) {
      closeHelpModal();
      return;
    }

    const overlay = document.createElement('div');
    overlay.id = MODAL_ID;
    overlay.style.cssText = `
      position: fixed; inset: 0; z-index: 10050;
      background: rgba(15, 23, 42, 0.72); backdrop-filter: blur(4px);
      display: flex; align-items: center; justify-content: center; padding: 16px;
    `;

    const shortcutHtml = SHORTCUT_GROUPS.map(
      g => `
        <div style="background:var(--bg-surface, #191c22); border:1px solid var(--border, #343a46); border-radius:8px; padding:10px 12px;">
          <div style="font-size:11px; font-weight:700; color:var(--accent, #4f8cff); margin-bottom:8px; letter-spacing:0.03em;">${g.title}</div>
          <div style="display:flex; flex-direction:column; gap:6px;">
            ${g.items
              .map(
                ([k, desc]) => `
              <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; font-size:11px; border-bottom:1px solid rgba(255,255,255,0.04); padding-bottom:5px;">
                <span style="color:var(--text-main, #e2e8f0);">${desc}</span>
                <span style="flex-shrink:0; text-align:right;">${renderKbd(k)}</span>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `
    ).join('');

    const featureHtml = FEATURE_GROUPS.map(
      f => `
        <div style="background:var(--bg-surface, #191c22); border:1px solid var(--border, #343a46); border-radius:8px; padding:10px 12px; display:flex; gap:10px; align-items:flex-start;">
          <div style="width:28px; height:28px; border-radius:6px; background:rgba(79,140,255,0.14); color:var(--accent, #4f8cff); display:flex; align-items:center; justify-content:center; flex-shrink:0; font-size:13px;">
            <i class="${f.icon}"></i>
          </div>
          <div>
            <div style="font-size:12px; font-weight:700; color:var(--text-main, #f1f5f9); margin-bottom:3px;">${f.title}</div>
            <div style="font-size:11px; color:var(--text-muted, #94a3b8); line-height:1.5;">${f.desc}</div>
          </div>
        </div>
      `
    ).join('');

    overlay.innerHTML = `
      <div style="
        width: 100%; max-width: 720px; max-height: 84vh;
        background: var(--bg-panel, #1e2128);
        border: 1px solid var(--border, #343a46); border-radius: 10px;
        box-shadow: 0 20px 50px rgba(0,0,0,0.6); color: var(--text-main, #f1f5f9);
        display: flex; flex-direction: column; overflow: hidden;
      ">
        <!-- ヘッダー -->
        <div style="display:flex; align-items:center; justify-content:space-between; padding:12px 16px; border-bottom:1px solid var(--border, #343a46); background:var(--bg-surface, #191c22);">
          <div style="display:flex; align-items:center; gap:8px; font-size:13px; font-weight:700;">
            <i class="fa-regular fa-circle-question" style="color:var(--accent, #4f8cff); font-size:15px;"></i>
            <span>PIXELIA ヘルプ</span>
          </div>
          <div style="display:flex; align-items:center; gap:6px;">
            <button type="button" class="btn btn-sm btn-primary" data-help-tab="shortcuts">ショートカット一覧</button>
            <button type="button" class="btn btn-sm" data-help-tab="features">機能・できること</button>
            <button type="button" class="btn btn-sm" id="help-close-btn" title="閉じる (Esc)" style="margin-left:6px;">✕</button>
          </div>
        </div>

        <!-- コンテンツ -->
        <div style="padding:14px 16px; overflow-y:auto; flex:1;">
          <div id="help-pane-shortcuts" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:10px;">
            ${shortcutHtml}
          </div>
          <div id="help-pane-features" style="display:none; grid-template-columns:repeat(auto-fit, minmax(290px, 1fr)); gap:10px;">
            ${featureHtml}
          </div>
        </div>

        <!-- フッター -->
        <div style="display:flex; align-items:center; justify-content:space-between; padding:9px 16px; border-top:1px solid var(--border, #343a46); background:var(--bg-surface, #191c22); font-size:11px; color:var(--text-muted, #94a3b8);">
          <span>ヒント：作業中に <strong>?</strong> キーを押すといつでも開閉できます（Mac の場合は Ctrl を Cmd に読み替え）。</span>
          <button type="button" class="btn btn-sm" id="help-ok-btn">閉じる</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const scPane = overlay.querySelector('#help-pane-shortcuts');
    const ftPane = overlay.querySelector('#help-pane-features');
    const tabBtns = overlay.querySelectorAll('[data-help-tab]');

    tabBtns.forEach(btn => {
      btn.onclick = () => {
        const target = btn.dataset.helpTab;
        tabBtns.forEach(b => b.classList.toggle('btn-primary', b.dataset.helpTab === target));
        scPane.style.display = target === 'shortcuts' ? 'grid' : 'none';
        ftPane.style.display = target === 'features' ? 'grid' : 'none';
      };
    });

    overlay.querySelector('#help-close-btn').onclick = closeHelpModal;
    overlay.querySelector('#help-ok-btn').onclick = closeHelpModal;
    overlay.addEventListener('mousedown', (e) => {
      if (e.target === overlay) closeHelpModal();
    });

    window.addEventListener('keydown', onModalKeyCapture, true);
  }

  ThumbStudio.registerPlugin({
    id: 'v2-help-modal',
    name: 'ヘルプ',
    init(api) {
      api.openHelpModal = openHelpModal;

      // 「?」キーでヘルプ開閉（入力中や別モーダル表示中は無視）
      window.addEventListener('keydown', (e) => {
        if (document.getElementById(MODAL_ID)) return;
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === '?') {
          e.preventDefault();
          openHelpModal();
        }
      });

      // ヘッダー右上にコンパクトな「?」アイコンボタンを配置
      const headerActions = document.getElementById('header-actions');
      if (headerActions && !document.getElementById('btn-pixelia-help')) {
        const btn = document.createElement('button');
        btn.id = 'btn-pixelia-help';
        btn.type = 'button';
        btn.className = 'btn';
        btn.title = 'ショートカット・機能一覧 (?)';
        btn.style.cssText = 'width:28px; height:26px; padding:0; font-size:13px;';
        btn.innerHTML = '<i class="fa-regular fa-circle-question"></i>';
        btn.onclick = openHelpModal;
        headerActions.appendChild(btn);
      }
    }
  });
})();
