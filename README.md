# BLOCK60

60 SERIES 第3弾 / Ver.1.0.0

## ゲーム概要
60秒間、左右に自動移動するブロックをタイミングよく落として積み上げるアーケードゲーム。

## 操作
- PC：クリックまたはスペースキー
- スマートフォン：ゲームエリアをタップ
- 一時停止：PAUSEボタン

## 仕様
- 制限時間：60秒
- 10秒ごとに移動速度が上昇
- ブロックを重ねた数がスコア
- 連続してブロックを揃えるとコンボ
- Supabase `scores` テーブルでオンラインランキング
- Supabase `game_analytics_events` テーブルでプレイ分析
- 共有プレイヤーIDキー：`60series_player_id`

## 公開前チェック
1. `scores` テーブルの既存スキーマ・RLSで書き込み/読み込みできることを確認
2. `game_analytics_events` にイベントが記録されることを確認
3. テスト用スコア・分析データを本番前に整理
4. PC・スマートフォンで操作確認
5. GitHub Pagesで公開URLを確認

## ファイル構成
- `index.html` : 画面構造
- `css/style.css` : デザイン
- `js/game.js` : ゲーム本体・分析イベント
- `js/ranking.js` : ランキング
- `js/supabase.js` : Supabase接続


## ランキング分離（公開前に実施）
1. `supabase-ranking-migration.sql` のSQLをSupabaseのSQL Editorで1回実行します。
2. `js/ranking.js` は `game_id = BLOCK60` のデータだけを保存・取得します。
3. 既存の過去スコアは、ゲームを特定できないため `LEGACY` として残ります。
4. SURVIVAL 60も作品別にするには、更新版の `ranking.js` を適用してください。
