# Self Transformation

Slack で続ける自己成長プログラムです。朝のチェックイン、夜の振り返り、習慣トラッカー、週次レビューを Slack 上で回します。

## できること

- `/checkin` 朝の意図・最重要タスク・気分を記録
- `/reflect` できたこと・学び・明日の一歩を記録
- `/habit` 習慣の追加と今日の達成
- `/weekly` 今週の進捗サマリー
- `/import` Slack export（`slack0820.zip` など）を読み、テーマとコミットメント候補を抽出
- 平日の朝夜と金曜夕方にリマインド（cron）

## セットアップ

1. [Slack API](https://api.slack.com/apps) で App を作成し、`slack-manifest.json` を読み込むか、同等の Slash Command / Bot Token / Socket Mode を設定する
2. Socket Mode を有効化し、App-Level Token（`connections:write`）を発行する
3. 環境変数を置く

```bash
cp .env.example .env
```

`.env` に `SLACK_BOT_TOKEN` / `SLACK_SIGNING_SECRET` / `SLACK_APP_TOKEN` を入れる。通知チャンネルを固定したい場合は `SLACK_NOTIFY_CHANNEL` も設定する（未設定なら、最初にコマンドを使ったユーザーへ DM）。

4. 起動

```bash
npm install
npm test
npm run dev
```

データは `data/journal.json` に保存されます。

## slack0820.zip の読み込み

この Cloud Agent 実行時点では、ワークスペースに `slack0820.zip` が含まれていませんでした。Slack の公式 export（チャンネルごとの日付 JSON が入った zip）を置いたうえで、次を実行してください。

```bash
mkdir -p data
# slack0820.zip を data/ に置く
npm run import -- data/slack0820.zip
```

起動中の Bot からは `/import` または `/import data/slack0820.zip` でも同じ処理が走ります。

zip が仕様書やソース一式だった場合は、そのファイルをこのリポジトリに追加してもらえれば、内容に合わせて実装を差し替えます。

## 日々の使い方

```
/checkin 集中して進める | PRレビューを完了 | 4
/habit done 学習
/reflect 仕様を整理した | 問いを先に置くと早い | 実装に着手 | 4
/weekly
```

デフォルト習慣は「運動 / 学習 / 睡眠7時間 / 振り返り」です。`/habit add 名前` で増やせます。
