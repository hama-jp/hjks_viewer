# HJKS 停止情報ビューア

発電所の停止情報を可視化・分析するWebアプリケーションです。発電情報公開システム（HJKS）から停止情報を定期的に取得し、ダッシュボード、タイムライン、詳細一覧で表示します。

**最終更新**: 2026-04-16

**デモサイト**: https://hama-jp.github.io/hjks_viewer/

## 概要

このプロジェクトは、日本の電力会社が公開する停止情報を自動取得し、わかりやすく可視化するツールです。以下のページで停止状況を確認できます:

- **概況** (`/`): 現在の停止容量、大型電源の故障・計画外停止、エリア別・発電形式別の内訳
- **停止情報** (`/outages`): 全停止情報の検索・絞り込み。一覧とタイムラインを切り替えて表示

主な特徴:
- ダークモード対応
- レスポンシブデザイン（モバイル・タブレット対応）
- リアルタイムデータの自動同期
- 複数期間のアーカイブデータに対応

## 技術スタック

### フロントエンド
- **Next.js 16.5.3**: React 19ベースのSSG/SSR
- **React 19.2.4**: UIコンポーネント
- **Tailwind CSS 4**: スタイリング
- **Zod 4.3.6**: データバリデーション
- **date-fns 4.1.0**: 日付操作

### バックエンド・スクリプト
- **TypeScript 5**: 型安全な開発
- **Node.js fetch API**: HTTP通信
- **csv-parse 7**: CSV解析

### テスト・開発ツール
- **Vitest 4.1.2**: ユニットテスト
- **Playwright 1.59.1**: E2Eテスト
- **ESLint 9**: コード品質チェック
- **TypeScript**: 型チェック

## ディレクトリ構成

```
hjks_viewer/
├── src/                          # フロントエンドソースコード
│   ├── app/                      # Next.js App Router
│   │   ├── layout.tsx           # ルートレイアウト（ヘッダー・フッター）
│   │   ├── page.tsx             # 概況
│   │   ├── timeline/page.tsx    # 旧URLの転送
│   │   ├── outages/page.tsx     # 停止情報（一覧・タイムライン）
│   │   └── globals.css          # グローバルスタイル
│   ├── components/               # Reactコンポーネント
│   │   ├── common/              # 共通コンポーネント
│   │   │   ├── ThemeToggle.tsx  # ダーク/ライトモード切り替え
│   │   │   ├── ErrorBoundary.tsx # エラー境界
│   │   │   ├── LoadingSpinner.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   ├── ChartCard.tsx    # チャート用カードコンポーネント
│   │   │   └── Navigation.tsx   # ナビゲーション
│   │   ├── charts/              # チャートコンポーネント
│   │   │   ├── OutageTimelineChart.tsx # タイムラインチャート
│   │   │   └── BreakdownChart.tsx      # エリア別・発電形式別の内訳
│   │   ├── outages/             # 停止情報の詳細・行表示
│   │   ├── filters/             # フィルタコンポーネント
│   │   │   ├── FilterPanel.tsx
│   │   │   ├── DateRangeFilter.tsx
│   │   │   ├── CheckboxGroup.tsx
│   │   │   └── useFilters.ts
│   │   └── tables/              # テーブルコンポーネント
│   │       ├── OutageTable.tsx
│   │       ├── SortableHeader.tsx
│   │       ├── Pagination.tsx
│   │       └── useTableState.ts
│   ├── lib/                     # ユーティリティ・ロジック
│   │   ├── data-loader.ts       # JSON/マニフェスト読み込み
│   │   ├── schemas.ts           # Zodスキーマ定義
│   │   ├── constants.ts         # マスタコード定義
│   │   ├── outage-utils.ts      # 状態判定・集計・表示整形
│   │   ├── timeline-utils.ts    # タイムラインの行・目盛り
│   │   ├── filter-utils.ts      # フィルタロジック
│   │   └── date-utils.ts        # 日付操作ユーティリティ
│   └── types/                   # TypeScript型定義
│       └── outage.ts            # 停止情報型定義
├── scripts/                      # バックエンドスクリプト
│   ├── fetch-outages.ts         # 停止情報取得スクリプト
│   ├── fetch-units.ts           # 発電機情報取得スクリプト
│   ├── sync-public-data.ts      # public/へのデータ同期
│   └── lib/                     # スクリプト共通ライブラリ
│       ├── fetchers.ts          # HJKS通信
│       ├── parsers.ts           # CSV/HTMLパース
│       ├── normalizers.ts       # データ正規化
│       └── archiver.ts          # アーカイブ処理
├── data/                         # ローカルデータ
│   └── normalized/              # 正規化済みJSON
│       ├── outages-current.json
│       └── outages-archive/     # 過去データ（四半期ごと）
├── public/                       # 静的ファイル・JSON公開用
│   ├── data/                    # クライアント側で読み込むJSON
│   │   ├── outages-current.json
│   │   ├── outages-archive/
│   │   ├── units.json
│   │   └── manifest.json
│   └── *.svg                    # ロゴなど
├── tests/                        # テスト
│   ├── unit/                    # ユニットテスト
│   │   ├── schemas.test.ts
│   │   ├── constants.test.ts
│   │   ├── filter-utils.test.ts
│   │   ├── outage-utils.test.ts
│   │   ├── timeline-utils.test.ts
│   │   ├── date-utils.test.ts
│   │   ├── parsers.test.ts
│   │   ├── normalizers.test.ts
│   │   └── archiver.test.ts
│   └── e2e/                     # E2Eテスト
│       ├── dashboard.spec.ts
│       ├── navigation.spec.ts
│       └── outages.spec.ts
├── package.json                 # npm依存関係
├── tsconfig.json               # TypeScript設定
├── next.config.ts              # Next.js設定（SSG出力）
├── vitest.config.ts            # Vitest設定
├── playwright.config.ts        # Playwright E2Eテスト設定
├── eslint.config.mjs           # ESLint設定
├── postcss.config.mjs          # PostCSS設定
└── README.md                   # このファイル
```

## セットアップ

### 環境要件
- Node.js 18 以上
- npm または yarn

### インストール手順

```bash
# リポジトリをクローン
git clone https://github.com/hama-jp/hjks_viewer.git
cd hjks_viewer

# 依存関係をインストール
npm install
# または
npm ci  # 本番環境・CI/CD用

# 環境変数を設定（オプション）
# basePath を変更したい場合は以下を設定:
# export NEXT_PUBLIC_BASE_PATH="/subdir"  # 例: GitHub Pages用
```

### 開発サーバーの起動

```bash
npm run dev
```

開発サーバーが `http://localhost:3000` で起動します。ファイル変更時に自動リロードされます。

## 開発コマンド

| コマンド | 説明 |
|---------|------|
| `npm run dev` | 開発サーバーを起動（ホットリロード有効） |
| `npm run build` | 本番用に静的ファイル生成（`out/` ディレクトリに出力） |
| `npm start` | ビルド済みアプリを実行（`out/` が必要） |
| `npm run lint` | ESLintで構文・スタイルチェック |
| `npm test` | Vitestでユニットテストを実行 |
| `npm run test:watch` | テストをwatch モード実行 |
| `npm run test:coverage` | カバレッジ報告書を生成 |
| `npm run test:e2e` | Playwriteで E2E テスト実行 |

## データ取得スクリプト

### 停止情報の取得

```bash
# 前日～当日分を取得（デフォルト）
npx tsx scripts/fetch-outages.ts --mode daily

# 当日の最新データを取得
npx tsx scripts/fetch-outages.ts --mode now

# 範囲指定で取得
npx tsx scripts/fetch-outages.ts --mode backfill --from 2024-01-01 --to 2024-12-31

# 全データを取得（フィルタなし）
npx tsx scripts/fetch-outages.ts --mode full
```

取得したデータは `data/normalized/` に保存されます。

### 発電機情報の取得

```bash
# 発電機マスタデータを取得
npx tsx scripts/fetch-units.ts
```

### パブリックデータの同期

```bash
# data/normalized/ → public/data/ へコピー＆manifest.json生成
npx tsx scripts/sync-public-data.ts
```

この処理はビルド前に実行され、クライアント側で読み込むJSONが最新に保たれます。

## 本番ビルド・デプロイ

### スタティック生成（推奨）

```bash
# 最新データを取得してビルド
npx tsx scripts/fetch-outages.ts --mode daily
npx tsx scripts/sync-public-data.ts
npm run build

# 生成されたファイルは `out/` ディレクトリにあります
```

`npm run build` は最後に `scripts/add-csp.ts` を実行し、書き出したHTMLにContent-Security-Policyを埋め込みます。外部のスクリプト・画像・APIを追加するときは `scripts/lib/csp.ts` の許可先も更新してください。

### GitHub Pages へのデプロイ

basePath を設定してビルドしてください:

```bash
export NEXT_PUBLIC_BASE_PATH="/hjks_viewer"
npm run build
# `out/` の内容をGitHub Pagesのディレクトリ（例：gh-pages）にコピー
```

### Vercel へのデプロイ

Vercel GUI から接続するか、Vercel CLI を使用:

```bash
npm install -g vercel
vercel --prod
```

データ取得スクリプトは `vercel.json` や Vercel Cron ジョブで定期実行可能です。

## ページ解説

### 概況 (`/`)

- **停止容量合計**: 現在停止中の件数・容量と、停止区分ごとの内訳
- **大型電源の故障・計画外停止・出力低下**: 次の条件をすべて満たす停止を、同じユニットは1件にまとめて表示
  - 停止容量が30万kW（300 MW）以上
  - 停止区分が「計画外停止」「出力低下」、または種別が「設備故障」（設備故障でも「計画停止」と登録されるものがあるため）
  - 開始から1年以内
- **停止中の内訳**: エリア別・発電形式別。容量と件数を切り替え可能。行を押すと該当する停止情報を開く

条件は `src/lib/outage-utils.ts` の `isMajorTrouble` で定義しています。

### 停止情報 (`/outages`)

- **絞り込み**: フリーテキスト（全角・半角を区別しない）、エリア、発電形式、停止開始日、停止区分。条件はURLに保存され、一覧とタイムラインで共通
- **一覧**: 停止中 / 予定 / 日程未定 / すべて を切り替え。見出しで並べ替え（情報の更新日時を含む）
- **タイムライン** (`/outages?view=timeline`): ユニットごとの停止期間。2週間・1か月・3か月・1年
- **次回更新の目安**: 直近20回の取得間隔（`public/data/update-history.json`）から計算。GitHub Actionsの定期実行は間引かれるため、cronの設定時刻ではなく実績を使う
- **詳細**: 行やバーを押すと、停止原因・復旧見通し・情報の更新日時などの全項目と、同じユニットの他の停止を表示

旧URLの `/timeline` は `/outages?view=timeline` へ転送されます。

## データフロー

```
HJKS サイト (https://hjks.jepx.or.jp)
    ↓
scripts/fetch-outages.ts
    ↓ (取得→パース→正規化→バリデーション)
data/normalized/outages-current.json
    ↓
scripts/sync-public-data.ts
    ↓ (コピー＋manifest.json生成)
public/data/outages-current.json
    ↓
npm run build (SSG)
    ↓
out/ (静的HTML)
    ↓ (デプロイ)
本番環境
    ↓
src/lib/data-loader.ts (fetch)
    ↓
React コンポーネント (表示)
```

## マスタコード

停止情報には以下のコードが使用されます。詳細は `src/lib/constants.ts` を参照:

### エリアコード
| コード | 地域 |
|--------|------|
| 1 | 北海道 |
| 2 | 東北 |
| 3 | 東京 |
| 4 | 中部 |
| 5 | 北陸 |
| 6 | 関西 |
| 7 | 中国 |
| 8 | 四国 |
| 9 | 九州 |
| 10 | 沖縄 |

### 発電形式コード
| コード | 形式 |
|--------|------|
| 1 | 原子力 |
| 2 | 火力(石炭) |
| 3 | 火力(ガス) |
| 4 | 火力(石油) |
| 5 | 水力 |
| 6 | 地熱 |
| 7 | 風力 |
| 8 | 太陽光・太陽熱 |
| 99 | その他 |

### 停止区分コード
| コード | 区分 |
|--------|------|
| 1 | 計画停止 |
| 2 | 計画外停止 |
| 3 | 出力低下 |

### 停止理由コード（抜粋）
| コード | 理由 |
|--------|------|
| 1 | 停止・定期検査等 |
| 2 | 停止・設備故障 |
| 3 | 停止・送電線等制約 |
| 5 | 停止・燃料制約 |
| 7 | 低下・設備故障 |

詳細は `src/lib/constants.ts` の `ASSORTMENTS` を参照してください。

## テスト

```bash
# ユニットテスト実行
npm test

# watch モード
npm run test:watch

# カバレッジレポート
npm run test:coverage
# レポートは coverage/ ディレクトリに出力
```

## トラブルシューティング

### ビルドが失敗する
- Node.js バージョンを確認: `node --version` (18以上が必要)
- `npm ci` で依存関係をクリーンインストール
- `.next` ディレクトリを削除して再ビルド: `rm -rf .next && npm run build`

### データが表示されない
- `public/data/outages-current.json` が存在するか確認
- ブラウザの DevTools でネットワークエラーを確認
- データ取得スクリプトが成功したか確認: `npx tsx scripts/fetch-outages.ts --mode now`

### テーマ切り替えが動作しない
- ブラウザの localStorage が有効か確認
- JavaScript が有効か確認
- ブラウザコンソールでエラーがないか確認

## ライセンス

このプロジェクトは MIT ライセンスの下で公開されています。詳細は [LICENSE](./LICENSE) を参照してください。

## 免責事項

本サイトに掲載している停止情報は、[発電情報公開システム（HJKS）](https://hjks.jepx.or.jp/hjks/outages)より取得したデータに基づいています。

本サイトの情報は参考目的で提供しており、正確性・完全性を保証するものではありません。データの取得・加工過程で誤りが生じる可能性があります。本サイトの情報に基づく判断・行動について、作成者は一切の責任を負いません。

## その他のリンク

- [HJKS 公式サイト](https://hjks.jepx.or.jp/hjks/outages)
- [JEPX](https://www.jepx.or.jp/)
- GitHub リポジトリ: [hama-jp/hjks_viewer](https://github.com/hama-jp/hjks_viewer)

## コントリビューション

バグ報告や機能提案は GitHub Issues からお願いします。

---

**作成者**: hama-jp  
**最終更新**: 2026-04-16
