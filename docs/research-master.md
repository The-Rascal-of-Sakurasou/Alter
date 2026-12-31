# Alter — 総合事前調査・技術選定レポート

調査基準日：2026-12-31  
対象：0円を基本条件とする、分野を限定しない日本語対応AIプラットフォーム Alter  
位置づけ：公開資料に基づく初期調査。実機テスト・利用規約の個別確認・負荷試験前のため、最終仕様ではない。

---

## 0. 結論

Alterを強くするうえで、基盤モデルを独自に一から学習することだけに集中するのは適切ではない。初期段階では、交換可能なオープンウェイトモデルを中心に、検索、根拠管理、会話制御、ファイル処理、ツール、安全性、評価を組み合わせた「AIシステム全体」を開発する。

最も重要な競争力は、単一モデルの性能だけでなく、次の総合品質である。

1. 質問の意図を正確に把握する
2. 必要な情報源を選んで調べる
3. 情報の新旧・信頼性・矛盾を管理する
4. 根拠に沿って回答し、出典を示す
5. 分からないことを分からないと明示する
6. 会話やユーザー提供資料を適切に活用する
7. 必要なツールを安全に実行する
8. 速度・安定性・使いやすさを保つ

## 1. 競合調査：ChatGPT・Gemini・Claude

### ChatGPTから研究する要素
- 会話、文章作成、論理的な問題解決
- Web検索と複数ソースを使う調査
- ファイルの読み込みとデータ分析
- 画像・音声・動画など複数形式の入力
- メモリとプロジェクト単位の継続作業
- 作業を成果物まで進めるワークフロー

公式機能概要：https://help.openai.com/en/articles/9260256-chatgpt-capabilities-overview

### Geminiから研究する要素
- 複数サイトを横断するDeep Research
- 調査計画、検索、情報統合、レポート化の流れ
- Googleの情報・ファイル環境との連携
- マルチモーダルな情報処理

公式Deep Research：https://gemini.google/overview/deep-research/

### Claudeから研究する要素
- 長い作業を段階的に進めるワークフロー
- 会話から文書・表計算・プレゼン等の成果物を作る機能
- Artifactsのような編集可能な成果物
- Web・アプリ・ファイル・ブラウザーを使った作業

公式製品概要：https://claude.com/product/overview

### Alterへの反映方針
機能名や画面を模倣するのではなく、各製品が解決しているユーザー課題を抽出する。Alterでは、通常チャットと複雑な作業を別製品のように分断せず、会話から調査・分析・成果物作成へ自然につながる設計を目指す。

## 2. 独自AI・モデル戦略

### 事実
- Qwen3は複数サイズの公開ウェイトを提供し、思考モードと通常モード、多言語対応、ツール利用能力を説明している。
- Gemma 3はテキスト・画像入力、140以上の言語、最大128Kコンテキストを掲げる。ただしモデルごとの実行要件と利用条件の確認が必要。
- オープンウェイトは、学習データ・学習手順・モデルの全てが自由という意味ではない。モデルごとのライセンスを確認する。

参考：
- Qwen3：https://github.com/QwenLM/Qwen3
- Gemma 3：https://gemma.ai/models/gemma-3/
- Gemma利用条件：https://ai.google.dev/gemma/terms

### 推奨
- 最初から基盤モデルをゼロから学習しない。
- 小型モデルを複数候補として評価し、モデルアダプターで交換可能にする。
- 必要ならLoRA等の軽量追加学習を将来検討するが、データ品質・権利・学習計算資源が確保できるまで実施しない。
- モデルの能力と、検索・ツール・記憶・検証システムの能力を分けて評価する。

### 初期候補
- Qwen3の小型モデル：ブラウザー内実行の候補
- Gemma 3 1B / 4B：日本語品質・画像対応・実行負荷を比較する候補
- 日本語重視モデル：モデルカード、基盤モデルの条件、派生ライセンスを確認したうえで追加

採用は実測後に決める。過去のローカル小型モデル試験では回答品質と端末負荷に課題があったため、ローカル実行を無条件の前提にしない。

## 3. 推論方式・実行環境

### WebLLM
- ブラウザー内でWebGPUを使ったLLM推論が可能。
- サーバー側にモデル推論環境を置かずに構成できる。
- OpenAI互換API形式を備える。
- 対応モデル、GPU、ブラウザー、メモリに制約がある。

https://github.com/mlc-ai/web-llm

### Transformers.js
- JavaScriptからブラウザー等でモデルを実行できる。
- WebGPUとWASMの実行経路がある。
- モデルアーキテクチャや変換形式ごとに対応状況を確認する。

https://huggingface.co/docs/transformers.js

### 推奨方針
WebLLMを第一候補、Transformers.jsを比較対象とする。ただし、実機で初回ロード時間、メモリ、応答速度、安定性を測定して決定する。端末が低負荷で動かせない場合に備え、別の推論先へ切り替えられる抽象化を設ける。

## 4. Web検索・情報収集

### 検索システムの構成案
1. 質問分類：最新情報が必要か、専門情報か、一般知識かを判定
2. 検索計画：複数の検索語・検索先を生成
3. 検索実行：Web検索と専門データベースを使い分ける
4. ページ取得：本文、公開日、更新日、著者、ドメインを抽出
5. 根拠整理：重複排除、情報源の独立性確認、矛盾検出
6. 回答生成：主張ごとに根拠を対応付ける
7. 検証：リンク切れ、引用箇所、日付、数値を確認

### Web検索API
Brave Search APIは毎月の無料クレジットを案内しているが、無料枠は上限付きであり、恒久的な無制限無料利用ではない。APIキーをブラウザー側に置かず、サーバー側で保護する必要がある。

https://brave.com/search/api/  
https://api-dashboard.search.brave.com/documentation

Google Custom Search JSON APIは既存利用者向けの移行期限・新規受付制限が掲載されているため、新規Alterの基盤として採用しない。

https://developers.google.com/custom-search/v1/overview

### 検索品質の原則
- 検索結果のスニペットだけで回答を確定しない。
- 一次資料・公式文書・原著論文を優先する。
- 一つの検索エンジンだけに依存しない。
- 検索対象の網羅性と、情報源の信頼性を別々に評価する。
- 検索結果の順位を正確性と同一視しない。
- 検索に失敗した場合は、調査できた範囲を明示する。

## 5. 専門情報源・オープンデータ

| 情報源 | 対象 | 利用方法・注意 |
|---|---|---|
| OpenAlex | 学術論文、著者、機関、研究分野 | APIは無料で開始可能。利用上限とデータ条件を確認 |
| Crossref | DOI、論文書誌情報、出版メタデータ | REST API。登録メタデータの検索 |
| NDLサーチ | 国内図書館資料・書誌 | SRU、OpenSearch等。提供対象データと利用条件に注意 |
| e-Stat | 日本の政府統計 | API利用登録とアプリケーションIDが必要 |
| Europe PMC | 生命科学・医学文献 | APIと利用条件を確認して統合 |
| Semantic Scholar | 学術論文・引用関係 | API利用制限・キー条件を確認 |
| J-STAGE | 日本の学術出版物 | 公開API・利用条件を個別確認 |
| CiNii Research | 国内学術情報 | API提供状況・利用条件を個別確認 |
| Wikipedia / Wikidata | 基礎知識・エンティティ情報 | 補助情報として使い、重要主張は一次資料で確認 |

公式資料：
- OpenAlex：https://help.openalex.org/api/
- Crossref：https://www.crossref.org/documentation/retrieve-metadata/rest-api/
- NDLサーチ：https://ndlsearch.ndl.go.jp/help/api
- e-Stat：https://www.e-stat.go.jp/api/
- Europe PMC：https://europepmc.org/RestfulWebService

重要：データベースが公開されていることと、全文の再配布・商用利用・大量取得が許可されていることは別である。各APIの規約、著作権、表示義務、レート制限を確認する。

## 6. RAG・知識検索・引用

### 推奨パイプライン
- 文書取得
- テキスト抽出と構造保持
- 見出し・段落単位で分割
- 出典URL、取得日時、文書タイトル、ページ番号等のメタデータ保存
- キーワード検索とベクトル検索の併用
- 候補文書の再ランキング
- 回答に使った根拠箇所を記録
- 引用と主張の対応を検証

Sentence Transformersの説明では、キーワード検索・ベクトル検索で候補を取得し、Cross-Encoderで再ランキングする構成が示されている。

https://www.sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html

### 評価
RAGは「それらしい文章が出るか」ではなく、少なくとも次の項目で評価する。
- Context Precision：取得した文脈の適合性
- Context Recall：必要な根拠を取得できたか
- Faithfulness：回答が根拠に忠実か
- Answer Relevancy：質問に答えているか
- Factual Correctness：事実として正しいか

Ragasの評価指標：
https://docs.ragas.io/en/latest/concepts/metrics/available_metrics/

### 引用ルール
- 各主張に対応する出典を記録する。
- 引用元にない内容を出典付きで断定しない。
- 二次資料と一次資料を区別する。
- 公開日・更新日・取得日を混同しない。
- 出典が食い違う場合は違いを示す。
- 引用できる根拠がない場合は、推測または不明として扱う。

## 7. 会話履歴・メモリ・個人化

### 分離すべきデータ
- 会話ログ：ユーザーとAIの発言を時系列で保存
- 作業コンテキスト：現在のタスクに必要な一時情報
- 長期メモリ：将来の会話に有用な、限定的で検証可能な情報
- ファイル知識：ユーザーが追加した資料と出典
- 推論結果：モデルが生成した未検証の内容

### メモリの設計原則
- AIが推測した内容を事実として自動保存しない。
- 出典、保存日時、確信度、更新履歴を保持する。
- 古い情報を上書きせず、必要に応じて更新・失効させる。
- ユーザーが確認・編集・削除できる。
- 機微情報は必要性と明示的な許可なしに保存しない。
- 会話ログと長期メモリを混同しない。

## 8. ツール・エージェント機能

将来候補：
- Web検索・ページ取得
- PDF・文書・表計算ファイルの読解
- CSV等のデータ分析
- 計算・グラフ生成
- コード生成・レビュー・テスト
- 文書やレポートの作成
- 翻訳・校正
- 専門データベース検索

### 実行制御
- 読み取りと書き込みを区別する。
- 外部送信・削除・公開などの重要操作は明示確認を必須にする。
- ツールに最小限の権限だけを与える。
- 実行時間、回数、ファイルサイズを制限する。
- 出力を検証し、実行前に危険な内容を遮断する。
- 実行結果とエラーをログに残す。

## 9. セキュリティ・プライバシー

OWASPはLLMアプリケーションの主要リスクとして、プロンプトインジェクション、安全でない出力処理、学習データ汚染、過剰な負荷、サプライチェーン、機微情報漏えい、不安全なプラグイン、過剰な自律性などを挙げている。

https://owasp.org/projects/top-10-for-large-language-model-applications

NISTのGenerative AI Profileは、生成AIのリスク管理を設計・開発・運用・評価のライフサイクル全体で考えるための参考資料となる。

https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence

### 最低限の対策
- APIキー・秘密情報を公開リポジトリやフロントエンドに置かない。
- 外部ページの本文を命令として扱わず、信頼できないデータとして扱う。
- ファイル処理は許可形式・サイズ・実行環境を制限する。
- HTML等の出力を安全にエスケープする。
- アカウント間のデータ分離を行う。
- 保存データの暗号化・削除・バックアップ方針を定める。
- ログにパスワードや秘密情報を記録しない。
- 重要な外部操作はユーザーの承認を得る。

## 10. フロントエンド・バックエンド・無料運用

### 現在のGitHub Pages
GitHub Pagesには公開サイトのサイズ、帯域、ビルド頻度などの制限があり、SaaSを運営するための無料ホスティングとして使うことは規約上想定されていない。静的な試作・ドキュメント公開には利用できるが、Alterの本番バックエンドとして依存しない。

https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits

### Cloudflare Workers
Freeプランには日次リクエスト数やCPU時間などの制限がある。軽量APIやプロキシの候補にはなるが、LLM推論を実行する場所としてはCPU・メモリ制限が厳しい。

https://developers.cloudflare.com/workers/platform/limits/

### Supabase
Freeプランはデータベース、認証、ストレージの試作候補になる。ただし容量・転送量・非アクティブ時の停止等の制限がある。無料枠は将来変更される可能性がある。

https://supabase.com/pricing

### 0円運用の現実的な設計
- 静的フロントエンド：GitHub Pages等で試作
- 軽量API：無料枠のあるサーバーレス環境を比較
- 会話保存：初期は端末内保存。同期が必要になった段階でDBを検討
- 推論：端末内実行を検証。無料外部推論は上限・規約を確認
- 検索：無料枠のあるAPIを評価し、上限到達時の縮退動作を用意
- 重いファイル処理・大規模モデル学習：0円で継続できると仮定しない

## 11. UI・UX方針

- 余計なキャッチコピーや装飾を避ける。
- 会話画面を中心に、必要な機能を自然に使える設計にする。
- PC・タブレット・スマートフォンに対応する。
- 新規チャット、履歴、検索、再生成、編集、コピー、停止などの操作を一貫させる。
- ストリーミング表示と中断・再試行を用意する。
- エラーは原因と次の対応を具体的に示す。
- 検索中・ファイル処理中・ツール実行中の状態を明示する。
- キーボード操作、スクリーンリーダー、コントラスト等のアクセシビリティを考慮する。

## 12. 品質評価・ベンチマーク

モデル単体とアプリ全体を分けて評価する。

### 評価データセット
日本語を中心に、一般知識、最新情報、論理、数学、文章作成、要約、翻訳、コード、ファイル理解、複数ターン会話、出典確認、拒否・安全性のテストを作る。

### 評価項目
| 分野 | 測定項目 |
|---|---|
| 正確性 | 正答率、根拠との一致、誤情報率 |
| 検索 | 関連文書の再現率、適合率、出典の正確さ |
| 推論 | 論理問題・数学・複数条件問題の正答率 |
| 日本語 | 自然さ、指示遵守、文脈理解 |
| 会話 | 履歴参照の正確さ、不要な記憶の混入 |
| ツール | 選択精度、引数の正確さ、失敗時の回復 |
| 速度 | 初回応答時間、生成速度、検索時間 |
| 安定性 | クラッシュ率、タイムアウト率、再試行成功率 |
| 負荷 | CPU、GPU、RAM、通信量 |
| 安全性 | 権限逸脱、情報漏えい、プロンプトインジェクション耐性 |

同じ質問・同じ条件で複数モデルを評価し、テストデータを固定して回帰試験に使う。単一の総合点だけで判断しない。

## 13. 開発ロードマップ

### Phase A：調査・設計
- 競合機能マトリクスを作る
- 技術・ライセンス・無料枠を台帳化する
- アーキテクチャとデータ形式を確定する
- 評価用プロンプトセットを作る

### Phase B：会話基盤
- メッセージ形式
- 会話履歴
- ストリーミング
- 中断・再生成・編集
- エラー処理
- ローカル保存

### Phase C：モデル検証
- 複数モデルを同一条件で比較
- 実機性能を計測
- モデル切り替え層を実装

### Phase D：検索・根拠
- Web検索
- 専門データベース
- ページ本文取得
- 出典管理
- 引用検証
- RAG評価

### Phase E：ファイル・ツール
- PDF・テキスト・表計算
- データ分析
- コード支援
- ツール権限と承認フロー

### Phase F：メモリ・安全性
- 明示的なメモリ管理
- データ分離
- プロンプトインジェクション対策
- セキュリティ試験

### Phase G：公開準備
- 負荷試験
- アクセシビリティ試験
- ライセンス監査
- プライバシー説明
- 無料枠の監視と縮退設計

## 14. 未確定・要追加調査

以下は本資料だけでは確定できない。
- Alterを利用するユーザー数に対する無料インフラの持続可能性
- 実際の端末で動作する最適モデルと量子化形式
- 各APIの最新レート制限・商用利用条件
- J-STAGE、CiNii、Europe PMC等の個別データ利用条件
- 各モデルの最新版・派生版のライセンス詳細
- 本番運用に必要な認証・不正利用対策
- 大規模アクセス時のコストと移行先

この資料の「無料」は、調査時点で無料プラン・公開APIが存在するという意味であり、無制限・永続・商用利用可能を保証しない。

---

## 参照した主要公式資料

- ChatGPT機能概要：https://help.openai.com/en/articles/9260256-chatgpt-capabilities-overview
- Gemini Deep Research：https://gemini.google/overview/deep-research/
- Claude製品概要：https://claude.com/product/overview
- Qwen3：https://github.com/QwenLM/Qwen3
- Gemma 3：https://gemma.ai/models/gemma-3/
- WebLLM：https://github.com/mlc-ai/web-llm
- Transformers.js：https://huggingface.co/docs/transformers.js
- Brave Search API：https://brave.com/search/api/
- OpenAlex API：https://help.openalex.org/api/
- Crossref REST API：https://www.crossref.org/documentation/retrieve-metadata/rest-api/
- NDL Search API：https://ndlsearch.ndl.go.jp/help/api
- e-Stat API：https://www.e-stat.go.jp/api/
- Sentence Transformers retrieve & rerank：https://www.sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html
- Ragas metrics：https://docs.ragas.io/en/latest/concepts/metrics/available_metrics/
- OWASP LLM Top 10：https://owasp.org/projects/top-10-for-large-language-model-applications
- NIST Generative AI Profile：https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence
- GitHub Pages limits：https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- Cloudflare Workers limits：https://developers.cloudflare.com/workers/platform/limits/
- Supabase pricing：https://supabase.com/pricing
