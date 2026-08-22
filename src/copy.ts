import type { AppData } from "./types.js";
import { weeklySummary } from "./journal.js";

const MOOD_LABEL: Record<number, string> = {
  1: "とても低い",
  2: "低め",
  3: "ふつう",
  4: "良い",
  5: "とても良い",
};

export function checkinPrompt(): string {
  return [
    "*朝のチェックイン*",
    "今日の自分を小さく整えます。次の3つを送ってください。",
    "",
    "`/checkin 意図 | 最重要タスク | 気分1-5`",
    "例: `/checkin 集中して進める | PRレビューを完了 | 4`",
  ].join("\n");
}

export function reflectPrompt(): string {
  return [
    "*夜の振り返り*",
    "できたこと・学び・明日の一歩を残しましょう。",
    "",
    "`/reflect できたこと | 学び | 明日の一歩 | 気分1-5`",
    "例: `/reflect 仕様を整理した | 問いを先に置くと早い | 実装に着手 | 4`",
  ].join("\n");
}

export function weeklyPrompt(data: AppData, userId: string, today: string): string {
  const summary = weeklySummary(data, userId, today);
  const habits = summary.habitStats
    .map((h) => `• ${h.name}: ${h.doneDays}/${h.totalDays}日 (${h.rate}%) / streak ${h.streak}`)
    .join("\n");
  const wins = summary.recentWins.slice(-5).map((w) => `• ${w}`).join("\n");
  const lessons = summary.recentLessons.slice(-5).map((w) => `• ${w}`).join("\n");
  return [
    `*週次レビュー* (${summary.weekStart} 〜 ${summary.weekEnd})`,
    `チェックイン ${summary.checkInCount}回 / 振り返り ${summary.reflectionCount}回`,
    `平均気分: ${summary.avgMood === null ? "未記録" : `${summary.avgMood} / 5`}`,
    "",
    "*習慣*",
    habits || "（習慣がまだありません。`/habit add 名前` で追加）",
    "",
    "*できたこと*",
    wins || "（なし）",
    "",
    "*学び*",
    lessons || "（なし）",
    "",
    "来週の焦点を1つ決めたら、`/checkin` に書いてください。",
  ].join("\n");
}

export function homeText(data: AppData, userId: string, today: string): string {
  const checkIn = data.checkIns.find((c) => c.userId === userId && c.date === today);
  const reflection = data.reflections.find((c) => c.userId === userId && c.date === today);
  const summary = weeklySummary(data, userId, today);
  return [
    "*Self Transformation*",
    "Slack で続ける、小さな自己成長ループです。",
    "",
    `今日: ${today}`,
    `朝: ${checkIn ? `${checkIn.intention} / ${checkIn.focus}（気分 ${checkIn.mood}）` : "未実施"}`,
    `夜: ${reflection ? reflection.nextStep : "未実施"}`,
    `今週のチェックイン: ${summary.checkInCount} / 振り返り: ${summary.reflectionCount}`,
    "",
    "コマンド: `/checkin` `/reflect` `/habit` `/weekly` `/import`",
  ].join("\n");
}

export function habitHelp(): string {
  return [
    "*習慣トラッカー*",
    "`/habit add 学習`  習慣を追加",
    "`/habit done 学習` 今日できたことにする",
    "`/habit list`  一覧と streak を表示",
  ].join("\n");
}

export { MOOD_LABEL };
