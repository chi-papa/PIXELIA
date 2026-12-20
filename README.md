# PIXELIA

> サムネイル・バナー制作に特化した、軽量・高速なブラウザベースのグラフィックデザインツール

外部フレームワークや重厚なビルドツールを一切使用せず、純粋な HTML / CSS / JavaScript（HTML5 Canvas）と **マイクロカーネル＋プラグインアーキテクチャ** で構築されています。  
サーバーサイド処理やデータベースは不要で、GitHub Pages などの静的ホスティングやローカル環境でそのまま動作します。

---

## 主な特徴

### 設計と UI

- **軽快なマイクロカーネル設計**  
  コアエンジン（`js/core.js`）を最小限に保ち、すべての描画ツールや UI パネルを独立したプラグイン（`js/plugins/*.js`）として分離。機能の追加・保守が容易です。
- **プロ仕様の 3 ペイン UI**  
  長時間の制作でも目が疲れにくいダークテーマを採用。左ツールバー・上部コンテキストバー・右ドックパネル（プロパティ・整列・キャンバス・アートボード・カラー・レイヤー）の直感的なレイアウトで素早く作業できます。
- **いつでも開けるショートカットヘルプ**  
  ヘッダー右上の `?` ボタン（または `?` キー）から、ショートカット一覧・機能一覧をいつでも確認できます。

### 制作に直結する実用機能

| カテゴリ | 主な機能 |
| :--- | :--- |
| **ホーム＆自動保存** | 起動時にキャンバスサイズプリセット（デフォルト正方形 500×500 / YouTube / SNS 正方形 / X / 縦長）を選択可能。サムネイル付き履歴保存、2分ごとのオートセーブ復元に対応。 |
| **テキスト＆フォント** | 商用利用可能な厳選 Google Fonts 17書体を動的ロード。自動折り返し・高さ自動調整、右上追従「フィット」ボタン、フチ文字、縦横揃え、シャドウプリセット5種を搭載。 |
| **画像配置・加工** | ドラッグ＆ドロップ配置、比率指定の非破壊トリミング、手動消しゴム（部分透過）、角丸、写真実寸へのボードフィット、写真調整（明るさ・コントラスト・彩度・ぼかし・モノクロ）。 |
| **図形・パス・バッジ** | 基本図形7種、頂点クリックのパス／矢印／多角形描画（`Shift` で45度スナップ・角丸・破線・閉パス塗りつぶし）、訴求バッジ3種、グループ化、クリッピングマスク、6方向整列・等間隔分布。 |
| **定規・グリッド・ボード** | ズーム／カーソル連動の定規（ルーラー）、間隔可変（10〜100px）の方眼グリッド、三分割グリッド＆5%セーフエリア、複数アートボードの追加・切替・複製。 |
| **保存＆高解像度書き出し** | プロジェクトの JSON 保存／読込に加え、PNG / JPG 書き出し時にファイル名指定・自動連番 `(1), (2)...`・レイアウト維持のままの出力サイズ変更（0.5x〜4x / 任意 px）に対応。 |

---

## 基本ショートカットキー

> Mac の場合は `Ctrl` を `Cmd` に読み替えてください。

| 操作 | ショートカット |
| :--- | :--- |
| 元に戻す / やり直し | <kbd>Ctrl</kbd> + <kbd>Z</kbd> / <kbd>Ctrl</kbd> + <kbd>Y</kbd>（<kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd>） |
| コピー / 貼り付け / 同位置ペースト | <kbd>Ctrl</kbd> + <kbd>C</kbd> / <kbd>Ctrl</kbd> + <kbd>V</kbd> / <kbd>Ctrl</kbd> + <kbd>F</kbd> |
| 複製 / ドラッグしながら複製 | <kbd>Ctrl</kbd> + <kbd>D</kbd> / <kbd>Alt</kbd> + ドラッグ |
| グループ化 / グループ解除 | <kbd>Ctrl</kbd> + <kbd>G</kbd> |
| 重ね順の変更（1つ前後 / 最前面・最背面） | <kbd>Ctrl</kbd> + <kbd>]</kbd>・<kbd>[</kbd> / <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>]</kbd>・<kbd>[</kbd> |
| 選択ツール / 手のひらツール | <kbd>V</kbd> / <kbd>H</kbd>（一時パンは <kbd>Space</kbd> + ドラッグ） |
| ズーム / 画面にフィット | <kbd>Ctrl</kbd> + ホイール / <kbd>Ctrl</kbd> + <kbd>0</kbd> |
| パスツールの起動（確定 / キャンセル） | <kbd>P</kbd>（<kbd>Enter</kbd> / <kbd>Esc</kbd>、<kbd>Shift</kbd> で45度スナップ） |
| テキストの直接編集 | ダブルクリック（<kbd>Ctrl</kbd> + <kbd>Enter</kbd> / <kbd>Esc</kbd> で確定） |
| 1px 微調整（10px 移動） | <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd>（<kbd>Shift</kbd> 併用で 10px） |
| 選択オブジェクトの削除 | <kbd>Delete</kbd> / <kbd>Backspace</kbd> |
| JSON 保存 / 画像書き出しモーダル | <kbd>Ctrl</kbd> + <kbd>S</kbd> / <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>E</kbd> |
| ショートカット・機能一覧ヘルプ | <kbd>?</kbd> |

---

## ディレクトリ構成

```text
PIXELIA/
├── index.html              # アプリケーション本体（プラグイン読み込み管理）
├── pixelia_B_pixel.mp4     # スタート画面用ロゴアニメーション（※任意配置）
├── images/
│   └── logo.png            # ヘッダーロゴ画像
├── css/
│   └── style.css           # ダークテーマ・3ペインレイアウトスタイル
└── js/
    ├── core.js             # マイクロカーネル（状態管理・描画ループ・履歴・選択・マスク制御）
    └── plugins/            # 機能別プラグイン群
        ├── image.js        # 画像レイヤー配置・トリミング・消しゴム透過・写真調整
        ├── text.js         # テキストレイヤー・Google Fonts 17書体動的ロード
        ├── shape.js        # 図形・帯レイヤー（塗りなし・角丸・不透明度対応）
        ├── path.js         # パス・矢印・多角形描画ツール
        ├── badge.js        # バッジ・装飾パーツ
        ├── align.js        # 整列・等間隔分布
        ├── canvas.js       # キャンバスサイズ・背景・定規（ルーラー）・方眼／三分割グリッド
        ├── artboards.js    # マルチアートボード管理・下部クイック切替バー
        ├── palette.js      # ブランドカラーパレット・使用中カラー抽出・スポイト
        ├── io.js           # JSON保存／読込・連番＆リサイズ対応 PNG/JPG 書き出し
        ├── home.js         # スタート画面・最近のプロジェクト履歴・自動保存
        └── help.js         # ショートカット＆機能一覧ヘルプモーダル
```

---

## プラグインの追加方法

`js/plugins/` 内に新しい `.js` ファイルを作成し、`ThumbStudio.registerPlugin()` で登録したうえで `index.html` の末尾に `<script>` タグを 1 行追加するだけで拡張できます。

```javascript
ThumbStudio.registerPlugin({
  id: 'my-custom-plugin',
  name: 'カスタム機能',
  init(api) {
    // 初期化処理
  }
});
```

---

## ライセンス

This project is licensed under the **MIT License** — see the `LICENSE` file for details.

なお、組み込まれている Google Fonts 各書体のライセンスは Google Fonts の規約（SIL Open Font License 等）に準拠します。



# PIXELIA

> A lightweight, fast, browser-based graphic design tool tailored for thumbnails and banners.

Built entirely with pure HTML, CSS, and JavaScript (HTML5 Canvas) on a **microkernel + plugin architecture**—no external frameworks or heavy build tools required.  
Everything runs 100% client-side with zero backend or database dependencies, making it ready to deploy on GitHub Pages or run locally straight from your browser.

---

## Key Features

### Architecture & UI

- **Lightweight Microkernel Design**  
  Keeps the core engine (`js/core.js`) minimal while isolating every drawing tool and UI panel into independent plugins (`js/plugins/*.js`), making features easy to add and maintain.
- **Pro-Grade 3-Pane UI**  
  Designed with an eye-friendly dark theme for long editing sessions. Features a left toolbar, top context bar, and right dock panel (Properties, Align, Canvas, Artboards, Color, Layers) for a fast, intuitive workflow.
- **Built-in Shortcut Help**  
  Click the `?` button in the top-right header (or press `?`) anytime to open the keyboard shortcuts and feature reference modal.

### Practical Design Tools

| Category | Features |
| :--- | :--- |
| **Home & Auto-Save** | Start screen with canvas size presets (Default Square 500×500, YouTube, SNS Square, X, Vertical). Supports thumbnail-previewed recent history and automatic saving every 2 minutes for recovery. |
| **Text & Typography** | Dynamically loads 17 curated, commercially usable Google Fonts. Includes auto-wrapping with height adjustment, a floating "Fit" button, text strokes, horizontal/vertical alignment, and 5 shadow presets. |
| **Image Editing** | Drag-and-drop image placement, aspect-ratio non-destructive cropping, manual eraser (partial transparency), rounded corners, one-click artboard-to-image fit, and photo adjustments (brightness, contrast, saturation, blur, grayscale). |
| **Shapes, Paths & Badges** | 7 basic shapes, click-to-plot path/arrow/polygon tool (`Shift` for 45° snap, corner rounding, dashed lines, closed fills), 3 promotional badge styles, grouping, clipping masks, and 6-way alignment & distribution. |
| **Rulers, Grids & Artboards** | Zoom/cursor-synced rulers, customizable square grid (10–100px), rule-of-thirds grid with 5% safe area, and multi-artboard support (add, switch, duplicate). |
| **Save & High-Res Export** | Save and load projects as JSON. Export to PNG/JPG with custom filenames, automatic numbering `(1), (2)...`, and layout-preserving output scaling (0.5x–4x or custom px). |

---

## Keyboard Shortcuts

> On macOS, replace `Ctrl` with `Cmd`.

| Action | Shortcut |
| :--- | :--- |
| Undo / Redo | <kbd>Ctrl</kbd> + <kbd>Z</kbd> / <kbd>Ctrl</kbd> + <kbd>Y</kbd> (<kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd>) |
| Copy / Paste / Paste in Place | <kbd>Ctrl</kbd> + <kbd>C</kbd> / <kbd>Ctrl</kbd> + <kbd>V</kbd> / <kbd>Ctrl</kbd> + <kbd>F</kbd> |
| Duplicate / Alt-Drag Duplicate | <kbd>Ctrl</kbd> + <kbd>D</kbd> / <kbd>Alt</kbd> + Drag |
| Group / Ungroup | <kbd>Ctrl</kbd> + <kbd>G</kbd> |
| Reorder Layers (Forward/Backward / Front/Back) | <kbd>Ctrl</kbd> + <kbd>]</kbd>・<kbd>[</kbd> / <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>]</kbd>・<kbd>[</kbd> |
| Select Tool / Hand Tool | <kbd>V</kbd> / <kbd>H</kbd> (Hold <kbd>Space</kbd> + Drag for temporary pan) |
| Zoom / Fit to Screen | <kbd>Ctrl</kbd> + Wheel / <kbd>Ctrl</kbd> + <kbd>0</kbd> |
| Path Tool (Confirm / Cancel) | <kbd>P</kbd> (<kbd>Enter</kbd> / <kbd>Esc</kbd>, hold <kbd>Shift</kbd> for 45° snap) |
| Inline Text Editing | Double-click (<kbd>Ctrl</kbd> + <kbd>Enter</kbd> / <kbd>Esc</kbd> to finish) |
| Nudge 1px (10px) | <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> (Hold <kbd>Shift</kbd> for 10px) |
| Delete Selected Objects | <kbd>Delete</kbd> / <kbd>Backspace</kbd> |
| Save Project JSON / Export Image Modal | <kbd>Ctrl</kbd> + <kbd>S</kbd> / <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>E</kbd> |
| Open / Close Shortcut Help | <kbd>?</kbd> |

---

## Directory Structure

```text
PIXELIA/
├── index.html              # Application entry point & plugin loader
├── pixelia_B_pixel.mp4     # Animated logo for the start screen (optional)
├── images/
│   └── logo.png            # Header logo image
├── css/
│   └── style.css           # Dark theme & 3-pane layout styles
└── js/
    ├── core.js             # Microkernel (state, render loop, history, selection, masking)
    └── plugins/            # Modular feature plugins
        ├── image.js        # Image placement, cropping, eraser transparency & photo adjustments
        ├── text.js         # Text layer & dynamic Google Fonts loader (17 fonts)
        ├── shape.js        # Shapes & banners (transparent fill, radius, opacity)
        ├── path.js         # Path, arrow & polygon drawing tool
        ├── badge.js        # Promotional badges & decorative labels
        ├── align.js        # Alignment & even distribution
        ├── canvas.js       # Canvas size, background, rulers & square/thirds grids
        ├── artboards.js    # Multi-artboard management & bottom quick-switch bar
        ├── palette.js      # Brand color palette, document color extraction & eyedropper
        ├── io.js           # JSON save/load & PNG/JPG export with numbering & scaling
        ├── home.js         # Start screen, recent projects & auto-save
        └── help.js         # Keyboard shortcuts & feature reference modal
```

---

## Adding a Custom Plugin

Create a new `.js` file inside `js/plugins/`, register it with `ThumbStudio.registerPlugin()`, and add a single `<script>` tag at the bottom of `index.html`:

```javascript
ThumbStudio.registerPlugin({
  id: 'my-custom-plugin',
  name: 'Custom Feature',
  init(api) {
    // Initialization logic
  }
});
```

---

## License

This project is licensed under the **MIT License** — see the `LICENSE` file for details.

The bundled Google Fonts are subject to their respective licenses (such as the SIL Open Font License) as provided by Google Fonts.
