import { App, LogLevel } from "@slack/bolt";
import cron from "node-cron";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import type { AppConfig } from "./config.js";
import { todayInTimeZone } from "./dates.js";
import {
  addHabit,
  applySlackImport,
  ensureDefaultHabits,
  parseMood,
  streakForHabit,
  toggleHabit,
  upsertCheckIn,
  upsertReflection,
} from "./journal.js";
import { checkinPrompt, habitHelp, homeText, reflectPrompt, weeklyPrompt } from "./copy.js";
import { JsonStore, storePath } from "./store.js";
import { formatImportSummary, parseSlackExportZip } from "./slack-export.js";
import type { AppData } from "./types.js";

function splitArgs(text: string | undefined): string[] {
  return (text ?? "")
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean);
}

export function createApp(config: AppConfig, store = new JsonStore(storePath(config.DATA_DIR))) {
  const slack = new App({
    token: config.SLACK_BOT_TOKEN,
    signingSecret: config.SLACK_SIGNING_SECRET,
    socketMode: true,
    appToken: config.SLACK_APP_TOKEN,
    logLevel: LogLevel.INFO,
  });

  const load = () => store.load();
  const save = (data: AppData) => store.save(data);
  const today = () => todayInTimeZone(config.TZ);

  slack.command("/checkin", async ({ command, ack, respond }) => {
    await ack();
    const [intention, focus, moodRaw] = splitArgs(command.text);
    if (!intention || !focus) {
      await respond(checkinPrompt());
      return;
    }
    let data = ensureDefaultHabits(load(), command.user_id, new Date().toISOString());
    data = upsertCheckIn(data, {
      date: today(),
      userId: command.user_id,
      intention,
      focus,
      mood: parseMood(moodRaw),
    });
    data = { ...data, lastUserId: command.user_id };
    save(data);
    await respond(
      `朝のチェックインを保存しました。\n意図: *${intention}*\n最重要: *${focus}*\n気分: ${parseMood(moodRaw)}/5`,
    );
  });

  slack.command("/reflect", async ({ command, ack, respond }) => {
    await ack();
    const [wins, lesson, nextStep, moodRaw] = splitArgs(command.text);
    if (!wins || !lesson || !nextStep) {
      await respond(reflectPrompt());
      return;
    }
    let data = ensureDefaultHabits(load(), command.user_id, new Date().toISOString());
    data = upsertReflection(data, {
      date: today(),
      userId: command.user_id,
      wins,
      lesson,
      nextStep,
      mood: parseMood(moodRaw),
    });
    const reflectHabit = data.habits.find((h) => h.userId === command.user_id && h.name === "振り返り");
    if (reflectHabit) {
      data = toggleHabit(data, command.user_id, reflectHabit.id, today(), true);
    }
    data = { ...data, lastUserId: command.user_id };
    save(data);
    await respond(`振り返りを保存しました。明日の一歩: *${nextStep}*`);
  });

  slack.command("/habit", async ({ command, ack, respond }) => {
    await ack();
    const parts = (command.text ?? "").trim().split(/\s+/);
    const action = parts[0] ?? "list";
    const name = parts.slice(1).join(" ").trim();
    let data = ensureDefaultHabits(load(), command.user_id, new Date().toISOString());

    if (action === "add" && name) {
      data = addHabit(data, command.user_id, name, new Date().toISOString());
      save(data);
      await respond(`習慣「${name}」を追加しました。`);
      return;
    }

    if (action === "done" && name) {
      const habit = data.habits.find((h) => h.userId === command.user_id && h.name === name);
      if (!habit) {
        await respond(`習慣「${name}」は見つかりません。\`/habit list\` で確認してください。`);
        return;
      }
      data = toggleHabit(data, command.user_id, habit.id, today(), true);
      save(data);
      await respond(`「${name}」を今日の達成にしました。streak ${streakForHabit(data, command.user_id, habit.id, today())}日`);
      return;
    }

    if (action === "list" || !action) {
      const lines = data.habits
        .filter((h) => h.userId === command.user_id)
        .map((h) => {
          const done = data.habitLogs.some(
            (l) => l.habitId === h.id && l.userId === command.user_id && l.date === today() && l.done,
          );
          return `• ${done ? "✅" : "⬜️"} ${h.name}（streak ${streakForHabit(data, command.user_id, h.id, today())}）`;
        });
      await respond([habitHelp(), "", "*今日の習慣*", lines.join("\n") || "（なし）"].join("\n"));
      return;
    }

    await respond(habitHelp());
  });

  slack.command("/weekly", async ({ command, ack, respond }) => {
    await ack();
    const data = ensureDefaultHabits(load(), command.user_id, new Date().toISOString());
    save(data);
    await respond(weeklyPrompt(data, command.user_id, today()));
  });

  slack.command("/import", async ({ command, ack, respond }) => {
    await ack();
    const specified = (command.text ?? "").trim();
    const candidates = specified
      ? [specified, join(config.DATA_DIR, specified)]
      : [
          join(config.DATA_DIR, "slack0820.zip"),
          "fixtures/slack0820.zip",
          "web/public/slack0820.zip",
          "slack0820.zip",
        ];
    const path = candidates.find((p) => existsSync(p));
    if (!path) {
      await respond(
        "Slack export の zip が見つかりませんでした。`fixtures/slack0820.zip` を使うか、`data/slack0820.zip` を置くか、`/import パス` を指定してください。",
      );
      return;
    }
    const summary = parseSlackExportZip(new Uint8Array(readFileSync(path)), path);
    const data = applySlackImport(load(), summary, command.user_id, new Date().toISOString());
    save(data);
    await respond(formatImportSummary(summary));
  });

  slack.event("app_home_opened", async ({ event, client }) => {
    const data = ensureDefaultHabits(load(), event.user, new Date().toISOString());
    save(data);
    await client.views.publish({
      user_id: event.user,
      view: {
        type: "home",
        blocks: [
          {
            type: "section",
            text: { type: "mrkdwn", text: homeText(data, event.user, today()) },
          },
        ],
      },
    });
  });

  slack.event("app_mention", async ({ event, say }) => {
    await say(
      `<@${event.user}> おはよう。\`/checkin\` で朝を始め、\`/reflect\` で夜を閉じてください。\`/weekly\` で今週を俯瞰できます。`,
    );
  });

  async function notify(text: string, userId?: string) {
    const client = slack.client;
    if (config.SLACK_NOTIFY_CHANNEL) {
      await client.chat.postMessage({ channel: config.SLACK_NOTIFY_CHANNEL, text });
      return;
    }
    const target = userId ?? load().lastUserId;
    if (!target) {
      console.warn("通知先ユーザーが未設定です。先に /checkin を実行するか SLACK_NOTIFY_CHANNEL を設定してください。");
      return;
    }
    const im = await client.conversations.open({ users: target });
    if (im.channel?.id) {
      await client.chat.postMessage({ channel: im.channel.id, text });
    }
  }

  function startSchedules() {
    cron.schedule(config.CHECKIN_CRON, () => {
      void notify(checkinPrompt());
    }, { timezone: config.TZ });
    cron.schedule(config.REFLECT_CRON, () => {
      void notify(reflectPrompt());
    }, { timezone: config.TZ });
    cron.schedule(config.WEEKLY_CRON, async () => {
      const data = load();
      const userId = data.lastUserId ?? "unknown";
      await notify(weeklyPrompt(data, userId, today()), data.lastUserId);
    }, { timezone: config.TZ });
  }

  return { slack, startSchedules, store };
}
