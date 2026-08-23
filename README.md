# Self Transformation

Slack export を読み込み、ブラウザで朝のチェックイン・夜の振り返り・習慣・週次レビューを回す自己成長プログラムです。Slack Bot としても使えます。

## ブラウザで使う（推奨）

```bash
npm install
npm run web
```

ブラウザで [http://localhost:5173](http://localhost:5173) を開きます。

- `slack0820.zip`（Slack 公式 export）を画面にドロップする
- または「slack0820 のデモを読み込む」でリポジトリ同梱のサンプル（`web/public/slack0820.zip`）を入れる
- 読み込んだテーマは習慣候補になり、コミットメントはクリックで今日の意図になります
- 記録はブラウザの localStorage に保存されます

本番用の静的ファイルは `npm run web:build` で `dist-web/` に出ます。

## slack0820.zip

リポジトリにはサンプルの Slack export を同梱しています。

| 場所 | 用途 |
| --- | --- |
| `fixtures/slack0820.zip` | CLI / テスト / Bot の既定入力 |
| `web/public/slack0820.zip` | ブラウザの「デモを読み込む」 |
| `data/slack0820.zip` | ローカル上書き用（gitignore） |

再生成:

```bash
npm run sample:zip
```

本物の Slack export がある場合は、同じファイル名で上書きするか画面にドロップしてください。

## Slack Bot として使う

1. [Slack API](https://api.slack.com/apps) で App を作成し、`slack-manifest.json` を読み込む
2. Socket Mode を有効化し、App-Level Token（`connections:write`）を発行する
3. `cp .env.example .env` してトークンを入れる
4. `npm run dev`

- `/checkin` 朝の意図・最重要タスク・気分
- `/reflect` できたこと・学び・明日の一歩
- `/habit` 習慣の追加と今日の達成
- `/weekly` 今週の進捗
- `/import` Slack export zip の読み込み
