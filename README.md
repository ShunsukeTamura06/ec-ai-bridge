# EC AI Bridge 🔍✨

EC商品ページからワンクリックで**競合分析**と**改善文案**を生成するChrome拡張機能。

## 特徴

- 🔑 **BYOK方式** — ユーザー自身のOpenAI APIキーを使用、ランニングコスト$0
- 🛒 **対応サイト** — Amazon.co.jp / Amazon.com / 楽天市場
- 🔍 **競合分析** — 商品の強み・弱み・価格ポジション・改善提案を自動分析
- ✍️ **文案改善** — SEO最適化されたタイトル・説明文を3パターン生成
- 🎨 **プレミアムUI** — ダークテーマ・glassmorphism・マイクロアニメーション
- ⚡ **Manifest V3** — 最新のChrome拡張仕様に完全準拠

## インストール方法

1. このリポジトリをクローン
   ```bash
   git clone https://github.com/ShunsukeTamura06/ec-ai-bridge.git
   ```
2. Chrome で `chrome://extensions` を開く
3. 右上の「**デベロッパー モード**」をON
4. 「**パッケージ化されていない拡張機能を読み込む**」をクリック
5. クローンした `ec-ai-bridge` フォルダを選択

## 使い方

1. **設定**: 拡張のオプションからOpenAI APIキーを入力・保存
2. **商品ページへ移動**: 対応ECサイトの商品ページを開く（アイコンに「ON」バッジ表示）
3. **分析実行**: ツールバーのアイコンをクリック → 分析ボタンを押す
4. **結果確認**: AI分析結果を確認、コピーボタンでクリップボードへ

## 技術スタック

- Chrome Extension Manifest V3
- Vanilla JavaScript (フレームワークなし)
- OpenAI API (GPT-4o-mini / GPT-4o)
- CSS Design System (Dark Theme)

## プロジェクト構成

```
ec-ai-bridge/
├── manifest.json              # 拡張設定
├── background/service-worker.js   # AI API通信
├── content/content.js         # 商品データ抽出
├── popup/                     # メインUI
├── options/                   # APIキー設定
├── styles/common.css          # デザインシステム
└── icons/                     # アイコン
```

## ライセンス

MIT
