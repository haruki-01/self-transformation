import { strFromU8, unzipSync } from "fflate";

function fileName(path: string): string {
  return path.replace(/\\/g, "/").split("/").pop() ?? path;
}

export interface SlackExportMessage {
  channel: string;
  user?: string;
  text: string;
  ts: string;
  subtype?: string;
}

export interface SlackExportSummary {
  source: string;
  channelCount: number;
  messageCount: number;
  userCount: number;
  channels: { name: string; messageCount: number }[];
  themes: { word: string; count: number }[];
  commitments: string[];
  sampleMessages: SlackExportMessage[];
}

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "that",
  "this",
  "with",
  "you",
  "are",
  "was",
  "have",
  "from",
  "です",
  "ます",
  "した",
  "して",
  "する",
  "これ",
  "それ",
  "あの",
  "こと",
  "もの",
  "ため",
  "よう",
  "ので",
  "けど",
  "から",
  "です",
  "ました",
  "ください",
]);

function parseJson(raw: string): unknown {
  return JSON.parse(raw);
}

export function parseSlackExportZip(buffer: Uint8Array, sourceName = "slack-export.zip"): SlackExportSummary {
  const files = unzipSync(buffer);
  const messages: SlackExportMessage[] = [];
  const users = new Set<string>();
  const channelNames = new Set<string>();

  for (const [entryName, bytes] of Object.entries(files)) {
    const name = entryName.replace(/\\/g, "/");
    if (name.endsWith("/")) continue;
    if (!name.endsWith(".json")) continue;

    const body = strFromU8(bytes);
    let parsed: unknown;
    try {
      parsed = parseJson(body);
    } catch {
      continue;
    }

    const base = name.split("/").pop() ?? name;
    if (base === "channels.json" || base === "users.json" || base === "integration_logs.json") {
      if (base === "channels.json" && Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && typeof item === "object" && "name" in item) {
            channelNames.add(String((item as { name: string }).name));
          }
        }
      }
      if (base === "users.json" && Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && typeof item === "object" && "id" in item) {
            users.add(String((item as { id: string }).id));
          }
        }
      }
      continue;
    }

    const channelFromPath = name.includes("/") ? name.split("/")[0] : "unknown";
    if (!Array.isArray(parsed)) continue;

    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const rec = item as Record<string, unknown>;
      const text = typeof rec.text === "string" ? rec.text.trim() : "";
      const ts = typeof rec.ts === "string" ? rec.ts : "";
      if (!text) continue;
      if (rec.type && rec.type !== "message") continue;
      channelNames.add(channelFromPath);
      if (typeof rec.user === "string") users.add(rec.user);
      messages.push({
        channel: channelFromPath,
        user: typeof rec.user === "string" ? rec.user : undefined,
        text,
        ts,
        subtype: typeof rec.subtype === "string" ? rec.subtype : undefined,
      });
    }
  }

  const byChannel = new Map<string, number>();
  for (const msg of messages) {
    byChannel.set(msg.channel, (byChannel.get(msg.channel) ?? 0) + 1);
  }

  const themes = extractThemes(messages.map((m) => m.text));
  const commitments = extractCommitments(messages);

  return {
    source: sourceName,
    channelCount: Math.max(channelNames.size, byChannel.size),
    messageCount: messages.length,
    userCount: users.size,
    channels: [...byChannel.entries()]
      .map(([name, messageCount]) => ({ name, messageCount }))
      .sort((a, b) => b.messageCount - a.messageCount),
    themes,
    commitments,
    sampleMessages: messages.filter((m) => m.text.length > 20).slice(0, 20),
  };
}

export function extractThemes(texts: string[], limit = 12): { word: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const text of texts) {
    const tokens = text
      .toLowerCase()
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/<[^>]+>/g, " ")
      .split(/[^\p{L}\p{N}#+]+/u)
      .filter((w) => w.length >= 2 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));
    for (const token of tokens) {
      counts.set(token, (counts.get(token) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function extractCommitments(messages: SlackExportMessage[]): string[] {
  const patterns = [
    /(今日|明日|今週|来週).{0,40}(する|やる|進める|仕上げる|書く|読む)/,
    /(will|gonna|going to)\s+.{3,80}/i,
    /(habit|習慣|目標|intent).{0,60}/i,
  ];
  const found: string[] = [];
  for (const msg of messages) {
    const line = msg.text.replace(/\s+/g, " ").trim();
    if (line.length < 8 || line.length > 180) continue;
    if (patterns.some((p) => p.test(line))) {
      found.push(line);
    }
    if (found.length >= 15) break;
  }
  return found;
}

export function formatImportSummary(summary: SlackExportSummary): string {
  const channels = summary.channels
    .slice(0, 8)
    .map((c) => `• #${c.name}: ${c.messageCount}件`)
    .join("\n");
  const themes = summary.themes
    .slice(0, 8)
    .map((t) => `• ${t.word} (${t.count})`)
    .join("\n");
  const commitments = summary.commitments.slice(0, 8).map((c) => `• ${c}`).join("\n");
  return [
    `*Slack export を読み込みました* (${fileName(summary.source)})`,
    `チャンネル ${summary.channelCount} / メッセージ ${summary.messageCount} / ユーザー ${summary.userCount}`,
    "",
    "*活発なチャンネル*",
    channels || "（なし）",
    "",
    "*よく出てきた言葉*",
    themes || "（なし）",
    "",
    "*コミットメント候補*",
    commitments || "（自動抽出できる発言はありませんでした）",
  ].join("\n");
}
