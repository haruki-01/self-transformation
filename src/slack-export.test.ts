import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import { extractCommitments, extractThemes, parseSlackExportZip } from "../src/slack-export.js";

function sampleZip(): Uint8Array {
  return zipSync({
    "channels.json": strToU8(
      JSON.stringify([{ id: "C1", name: "self-growth" }, { id: "C2", name: "random" }]),
    ),
    "users.json": strToU8(JSON.stringify([{ id: "U1", name: "haruki" }])),
    "self-growth/2026-08-20.json": strToU8(
      JSON.stringify([
        {
          type: "message",
          user: "U1",
          ts: "1",
          text: "今日は習慣トラッカーを実装する。目標は毎日チェックインすること。",
        },
        {
          type: "message",
          user: "U1",
          ts: "2",
          text: "明日は振り返りのテンプレートを書く",
        },
      ]),
    ),
  });
}

describe("slack export", () => {
  it("parses a Slack export zip", () => {
    const summary = parseSlackExportZip(sampleZip(), "slack0820.zip");
    expect(summary.messageCount).toBe(2);
    expect(summary.userCount).toBe(1);
    expect(summary.channels[0]?.name).toBe("self-growth");
    expect(summary.commitments.length).toBeGreaterThan(0);
  });

  it("parses the committed fixtures/slack0820.zip", () => {
    const path = resolve("fixtures/slack0820.zip");
    const summary = parseSlackExportZip(new Uint8Array(readFileSync(path)), "slack0820.zip");
    expect(summary.channelCount).toBe(3);
    expect(summary.messageCount).toBe(9);
    expect(summary.userCount).toBe(1);
    expect(summary.commitments.length).toBeGreaterThan(0);
    expect(summary.channels.map((c) => c.name).sort()).toEqual(["habits", "learning", "self-growth"]);
  });

  it("extracts themes and commitments", () => {
    const themes = extractThemes(["習慣 習慣 学習", "学習を続ける"]);
    expect(themes[0]?.word).toBe("習慣");
    const commitments = extractCommitments([
      { channel: "x", text: "今週は毎日学習する", ts: "1" },
    ]);
    expect(commitments).toHaveLength(1);
  });
});
