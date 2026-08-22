import { describe, expect, it } from "vitest";
import { addDays, startOfWeek, todayInTimeZone } from "../src/dates.js";
import {
  addHabit,
  applySlackImport,
  ensureDefaultHabits,
  parseMood,
  streakForHabit,
  toggleHabit,
  upsertCheckIn,
  upsertReflection,
  weeklySummary,
} from "../src/journal.js";
import { emptyData } from "../src/types.js";

describe("dates", () => {
  it("formats today in Tokyo", () => {
    const stamp = todayInTimeZone("Asia/Tokyo", new Date("2026-08-20T15:00:00Z"));
    expect(stamp).toBe("2026-08-21");
  });

  it("starts week on Monday", () => {
    expect(startOfWeek("2026-08-22")).toBe("2026-08-17");
  });
});

describe("journal", () => {
  it("tracks habit streaks", () => {
    let data = emptyData();
    data = ensureDefaultHabits(data, "U1", "2026-08-20T00:00:00Z");
    const habit = data.habits.find((h) => h.name === "学習")!;
    data = toggleHabit(data, "U1", habit.id, "2026-08-20", true);
    data = toggleHabit(data, "U1", habit.id, "2026-08-21", true);
    data = toggleHabit(data, "U1", habit.id, "2026-08-22", true);
    expect(streakForHabit(data, "U1", habit.id, "2026-08-22")).toBe(3);
    expect(streakForHabit(data, "U1", habit.id, "2026-08-23")).toBe(0);
  });

  it("builds a weekly summary", () => {
    let data = emptyData();
    data = ensureDefaultHabits(data, "U1", "2026-08-17T00:00:00Z");
    data = upsertCheckIn(data, {
      date: "2026-08-17",
      userId: "U1",
      intention: "集中",
      focus: "設計",
      mood: 4,
    });
    data = upsertReflection(data, {
      date: "2026-08-17",
      userId: "U1",
      wins: "設計できた",
      lesson: "先に問いを置く",
      nextStep: "実装",
      mood: 5,
    });
    const summary = weeklySummary(data, "U1", "2026-08-22");
    expect(summary.checkInCount).toBe(1);
    expect(summary.reflectionCount).toBe(1);
    expect(summary.avgMood).toBe(4.5);
    expect(summary.weekStart).toBe("2026-08-17");
  });

  it("parses mood with fallback", () => {
    expect(parseMood("5")).toBe(5);
    expect(parseMood("x")).toBe(3);
  });

  it("does not duplicate habit names", () => {
    let data = emptyData();
    data = addHabit(data, "U1", "読書", "2026-08-20T00:00:00Z");
    data = addHabit(data, "U1", "読書", "2026-08-20T00:00:00Z");
    expect(data.habits.filter((h) => h.name === "読書")).toHaveLength(1);
  });

  it("adds days correctly", () => {
    expect(addDays("2026-08-31", 1)).toBe("2026-09-01");
  });

  it("applies a Slack import into the journal", () => {
    const data = applySlackImport(
      emptyData(),
      {
        source: "slack0820.zip",
        channelCount: 1,
        messageCount: 2,
        userCount: 1,
        channels: [{ name: "self-growth", messageCount: 2 }],
        themes: [{ word: "習慣", count: 3 }],
        commitments: ["今日は習慣トラッカーを実装する"],
        sampleMessages: [],
      },
      "U1",
      "2026-08-22T00:00:00Z",
    );
    expect(data.lastImport?.messageCount).toBe(2);
    expect(data.lastImport?.commitments[0]).toContain("習慣");
    expect(data.habits.some((h) => h.name === "学習")).toBe(true);
    expect(data.habits.some((h) => h.name === "streak")).toBe(false);
  });
});
