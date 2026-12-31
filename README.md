# Alter

Alterは、分野を限定しない日本語対応AIプラットフォームの開発プロジェクトです。

## 開発方針

- 開発・運用費用0円を目標とする。
- ChatGPT、Gemini、Claudeを機能・品質・UXの研究対象とする。
- 特定のモデルやサービスに過度に依存しない構成を目指す。
- 正確性、自然な会話、速度、使いやすさ、安全性を重視する。
- 不確かな情報を断定せず、根拠を確認できる設計にする。

## 現在の状態

チャットには画像（JPEG/PNG/WebP/GIF）と動画（MP4/WebM/QuickTime）を添付でき、IndexedDBに保存して会話履歴から再表示できます。現行のQwen3.5 WebLLM構成は画像・動画の内容を直接認識しないため、ファイル名・形式・容量のみをモデルに伝え、内容を見たふりをしないようにしています。画像・動画生成機能は未実装です。

WebLLMではQwen3.5-2Bを優先して起動し、初期化に失敗した場合はQwen3.5-0.8Bへ切り替える構成です。2Bの推定VRAM要件は約2.2GB、0.8Bは約1.6GBですが、実機の共有メモリ・速度・安定性は別途検証が必要です。2Bの採用は暫定であり、実機での日本語品質・応答速度・負荷の比較は未完了です。

## 開発資料

| 資料 | 内容 |
|---|---|
| [開発計画・進捗管理](docs/development-plan.md) | フェーズ、作業項目、完了条件 |
| [アーキテクチャ](docs/architecture.md) | システム構成と技術方針 |
| [AI開発方針](docs/ai-development.md) | モデル、RAG、ツール等の開発方針 |
| [モデル評価](docs/model-evaluation.md) | モデルと推論ランタイムの比較 |
| [総合事前調査](docs/research-master.md) | 競合、検索、データ、セキュリティ等の調査 |

## サイト・テスト

| リンク | 内容 |
|---|---|
| [Alter 公開サイト](https://the-rascal-of-sakurasou.github.io/Alter/) | 現在の公開版 |
| [GitHubリポジトリ](https://github.com/The-Rascal-of-Sakurasou/Alter) | ソースコード・変更履歴 |
| [ブラウザー・リンク自動テスト](https://github.com/The-Rascal-of-Sakurasou/Alter/actions/workflows/smoke.yml) | Playwright/ChromiumによるUI・リンクの回帰テスト |
| [自動テストコード](https://github.com/The-Rascal-of-Sakurasou/Alter/blob/main/tests/smoke.mjs) | 送信、Markdown、コピー、履歴、レスポンシブ、リンクのテスト |
| [公開前判定表](docs/model-evaluation.md#最終調整公開前判定表-2026-12-31) | 実装・実機確認・品質評価の判定基準 |
| [モデル評価計画](docs/model-evaluation.md) | 固定問題、採点基準、モデル比較 |
| [開発計画](docs/development-plan.md) | 実装状況、未完了項目、開発フェーズ |
| [アーキテクチャ](docs/architecture.md) | AI・検索・検証の構成方針 |
| [AI開発方針](docs/ai-development.md) | モデル、検索、ツール等の開発方針 |
| [総合事前調査](docs/research-master.md) | 競合、検索、データ、セキュリティ等の調査 |

自動テストはWebLLMと検索APIをモックして、送信・Markdown・コピー・履歴・リンク表示を確認する。実モデルの推論品質、WebGPU、実際のTavily接続、実機負荷は別途確認が必要。GitHub Actionsの最新実行結果は、上記の自動テストリンクから確認できる。
## 注意

無料プランや公開モデルには、利用上限、ライセンス、端末性能等の制約があります。0円運用は目標であり、無制限の利用や将来にわたる無料提供を保証するものではありません。
