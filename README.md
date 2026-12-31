# Alter

Alterは、分野を限定しない日本語対応AIプラットフォームの開発プロジェクトです。

## 開発方針

- 開発・運用費用0円を目標とする。
- ChatGPT、Gemini、Claudeを機能・品質・UXの研究対象とする。
- 特定のモデルやサービスに過度に依存しない構成を目指す。
- 正確性、自然な会話、速度、使いやすさ、安全性を重視する。
- 不確かな情報を断定せず、根拠を確認できる設計にする。

## 現在の状態

WebLLMでQwen3.5-0.8Bをブラウザー内で実行する構成に変更しました。従来の2Bモデルより推定VRAM要件が小さいモデルを採用し、会話履歴・検索結果・生成トークン数もさらに制限しています。小型化により応答品質が下がる可能性があるため、実機での速度・メモリ・日本語品質の比較は未完了です。

## 開発資料

| 資料 | 内容 |
|---|---|
| [開発計画・進捗管理](docs/development-plan.md) | フェーズ、作業項目、完了条件 |
| [アーキテクチャ](docs/architecture.md) | システム構成と技術方針 |
| [AI開発方針](docs/ai-development.md) | モデル、RAG、ツール等の開発方針 |
| [モデル評価](docs/model-evaluation.md) | モデルと推論ランタイムの比較 |
| [総合事前調査](docs/research-master.md) | 競合、検索、データ、セキュリティ等の調査 |

## サイト・テスト

- [Alterを開く](https://the-rascal-of-sakurasou.github.io/Alter/)
- [GitHub Actions — ブラウザー・リンク自動テスト](https://github.com/The-Rascal-of-Sakurasou/Alter/actions/workflows/smoke.yml)
- [モデル評価・公開前判定表](docs/model-evaluation.md)

自動テストはWebLLMと検索APIをモックして、送信・Markdown・コピー・履歴・リンク表示を確認する。実モデルの推論品質、WebGPU、実際のTavily接続、実機負荷は別途確認が必要。

## 注意

無料プランや公開モデルには、利用上限、ライセンス、端末性能等の制約があります。0円運用は目標であり、無制限の利用や将来にわたる無料提供を保証するものではありません。
