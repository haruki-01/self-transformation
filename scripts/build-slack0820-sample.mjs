import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { strToU8, zipSync } from "fflate";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const channels = [
  { id: "C01SELFGROW", name: "self-growth", created: 1724140800 },
  { id: "C02HABITS", name: "habits", created: 1724140800 },
  { id: "C03LEARNING", name: "learning", created: 1724140800 },
];

const users = [
  {
    id: "U01HARUKI",
    name: "haruki",
    real_name: "春希",
    profile: { display_name: "春希", real_name: "春希" },
  },
];

const selfGrowth = [
  {
    type: "message",
    user: "U01HARUKI",
    ts: "1724140800.000100",
    text: "今日は習慣トラッカーを実装する。目標は毎日チェックインすること。",
  },
  {
    type: "message",
    user: "U01HARUKI",
    ts: "1724144400.000200",
    text: "朝の意図を書いてから最重要タスクに集中する流れが良さそう。",
  },
  {
    type: "message",
    user: "U01HARUKI",
    ts: "1724151600.000300",
    text: "明日は振り返りのテンプレートを書く",
  },
];

const habits = [
  {
    type: "message",
    user: "U01HARUKI",
    ts: "1724227200.000100",
    text: "今週は学習の streak を切らさない",
  },
  {
    type: "message",
    user: "U01HARUKI",
    ts: "1724230800.000200",
    text: "習慣: 朝のチェックイン / 夜の振り返り / 読書 20 分",
  },
  {
    type: "message",
    user: "U01HARUKI",
    ts: "1724313600.000300",
    text: "今日は運動をやる。目標は週3回キープ。",
  },
];

const learning = [
  {
    type: "message",
    user: "U01HARUKI",
    ts: "1724400000.000100",
    text: "Slack export を読み込んでテーマとコミットメントを抽出する",
  },
  {
    type: "message",
    user: "U01HARUKI",
    ts: "1724403600.000200",
    text: "来週は週次レビューの UI を進める",
  },
  {
    type: "message",
    user: "U01HARUKI",
    ts: "1724486400.000300",
    text: "学習メモ: TypeScript と Vite でブラウザ実装を固める",
  },
];

const bytes = zipSync({
  "channels.json": strToU8(JSON.stringify(channels, null, 2)),
  "users.json": strToU8(JSON.stringify(users, null, 2)),
  "self-growth/2026-08-20.json": strToU8(JSON.stringify(selfGrowth, null, 2)),
  "habits/2026-08-21.json": strToU8(JSON.stringify(habits, null, 2)),
  "learning/2026-08-22.json": strToU8(JSON.stringify(learning, null, 2)),
});

const targets = [
  resolve(root, "fixtures/slack0820.zip"),
  resolve(root, "web/public/slack0820.zip"),
];

for (const target of targets) {
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, bytes);
}

// Local convenience copy (gitignored under data/)
const dataTarget = resolve(root, "data/slack0820.zip");
mkdirSync(dirname(dataTarget), { recursive: true });
copyFileSync(targets[0], dataTarget);

console.log(`slack0820.zip ready (${bytes.length} bytes)`);
for (const target of targets) console.log(`- ${target}`);
