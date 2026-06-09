# ポモドーロタイマー — アーキテクチャ案

## 概要
本プロジェクトは、シンプルなフロントエンド（HTML/CSS/JavaScript）と軽量なFlaskバックエンドを組み合わせたWebアプリとして実装します。初期はオフライン対応のMVP（`localStorage`中心）で開始し、将来的にサーバ保存・同期機能（SQLite/REST API）を追加します。

## 主要コンポーネント
- **Frontend（静的）**: 単一ページ（`templates/index.html`）と静的資産（`static/css`, `static/js`）。UIはモックに準拠した円形プログレス、中央時刻表示、操作ボタン、進捗カードで構成。
- **Backend（Flask）**: 履歴保存・集計・将来的なユーザー管理用のAPI。開発はSQLite、SQLAlchemyを採用しやすくする。
- **Persistence**: 初期は`localStorage`でオフラインに対応。オプトインでAPIへ送信してサーバ保存を行うアダプタを用意。

## API設計（案）
- `GET /api/progress/today` — 当日の集計を返す
- `POST /api/sessions` — セッション完了を記録（payload: start, end, type）
- `GET /api/sessions?date=YYYY-MM-DD` — 日別履歴

APIは薄いラッパーにして、集計ロジックは独立した関数でテスト可能にする。

## データモデル（簡易）
- `Session`:
  - `id`, `user_id?`, `type` (`focus|short_break|long_break`), `start_iso`, `end_iso`, `duration_sec`

## フロント設計（テスト容易性を重視）
- **Timerコア** (`static/js/timer.js`)
  - 純粋なクラスで `start()`, `pause()`, `reset()`, `getRemaining()` を持つ。
  - 依存注入: `timeProvider`（既定:`() => Date.now()`）、`scheduler`（既定:setIntervalラッパー）、`storageAdapter`、`onTick`/`onEnd`。
  - これにより時間経過のシミュレーションや副作用のモックが可能。
- **Renderer**: DOM更新はTimerのイベント購読のみを行う薄いモジュールにする。
- **Storage Adapter**: `LocalStorageAdapter` と `ApiAdapter` を実装し、テストでは `MockStorage` を注入する。

## タイマー精度設計
- 表示は `targetEnd = start + duration` を保持し、表示更新は `timeProvider()` による差分計算で行う（`setInterval`の遅延を補正）。
- タブ非アクティブやスリープ復帰に強くするため、経過は常に実時刻差で評価する。

## バックエンド設計（テスト容易性）
- **アプリファクトリーパターン**: `create_app(config)` を採用し、テスト時は `TESTING=True` と `sqlite:///:memory:` を使えるようにする。
- **DBロジックの分離**: ルートは薄く、集計や保存ロジックは引数を取る純関数に分離してユニットテスト可能にする。

## テスト戦略
- フロント（JS）: Jest + @testing-library/dom（JSDOM）で `Timer` の単体テスト、RendererのDOM相互作用テストを実施。
- バック（Python）: pytest + Flask test_client と in-memory SQLiteでAPIの統合テスト。

## ユニットテスト向け改善点（実装ガイド）
- すべての副作用（時刻取得、ストレージ、fetch）は注入可能にする。
- 時間計算やフォーマットは小さな純関数に分割してテストする。
- Flaskは `create_app` を必須にして設定差し替えを容易にする。

## 推奨プロジェクト構成
```
1.pomodoro/
  app.py               # Flask エントリ（create_app）
  templates/index.html
  static/
    css/styles.scss
    js/timer.js
    js/renderer.js
    js/storage.js
  models.py
  requirements.txt
tests/
  frontend/
  backend/
```

## デプロイ案
- 小規模向けにHeroku, Railway, Fly.ioなど。静的フロントはGitHub Pages、APIは別ホストも可。

## 次のアクション（短期）
- `templates/index.html` と `static/js/timer.js` の雛形実装を行い、`Timer` のユニットテストを書いて検証する。

---
作成日: 2026-06-09
