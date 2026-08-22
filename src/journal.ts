import type { AppData, CheckIn, Habit, HabitLog, Mood, Reflection, SlackImport } from "./types.js";
import { DEFAULT_HABITS } from "./types.js";
import { addDays, dateRangeInclusive, startOfWeek } from "./dates.js";
import type { SlackExportSummary } from "./slack-export.js";

function id(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function ensureDefaultHabits(data: AppData, userId: string, nowIso: string): AppData {
  const existing = new Set(data.habits.filter((h) => h.userId === userId).map((h) => h.name));
  const added: Habit[] = DEFAULT_HABITS.filter((name) => !existing.has(name)).map((name) => ({
    id: id("habit"),
    userId,
    name,
    createdAt: nowIso,
  }));
  if (added.length === 0) return data;
  return { ...data, habits: [...data.habits, ...added] };
}

export function upsertCheckIn(
  data: AppData,
  input: Omit<CheckIn, "createdAt"> & { createdAt?: string },
): AppData {
  const createdAt = input.createdAt ?? new Date().toISOString();
  const next = data.checkIns.filter((c) => !(c.userId === input.userId && c.date === input.date));
  next.push({ ...input, createdAt });
  return { ...data, checkIns: next };
}

export function upsertReflection(
  data: AppData,
  input: Omit<Reflection, "createdAt"> & { createdAt?: string },
): AppData {
  const createdAt = input.createdAt ?? new Date().toISOString();
  const next = data.reflections.filter((c) => !(c.userId === input.userId && c.date === input.date));
  next.push({ ...input, createdAt });
  return { ...data, reflections: next };
}

export function addHabit(data: AppData, userId: string, name: string, nowIso: string): AppData {
  const trimmed = name.trim();
  if (!trimmed) return data;
  if (data.habits.some((h) => h.userId === userId && h.name === trimmed)) return data;
  return {
    ...data,
    habits: [...data.habits, { id: id("habit"), userId, name: trimmed, createdAt: nowIso }],
  };
}

export function toggleHabit(
  data: AppData,
  userId: string,
  habitId: string,
  date: string,
  done: boolean,
): AppData {
  const next = data.habitLogs.filter(
    (log) => !(log.userId === userId && log.habitId === habitId && log.date === date),
  );
  const entry: HabitLog = { habitId, userId, date, done };
  return { ...data, habitLogs: [...next, entry] };
}

export function streakForHabit(data: AppData, userId: string, habitId: string, today: string): number {
  let streak = 0;
  let cursor = today;
  for (;;) {
    const log = data.habitLogs.find(
      (l) => l.userId === userId && l.habitId === habitId && l.date === cursor && l.done,
    );
    if (!log) break;
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function weeklySummary(data: AppData, userId: string, today: string) {
  const weekStart = startOfWeek(today);
  const days = dateRangeInclusive(weekStart, today);
  const checkIns = data.checkIns.filter((c) => c.userId === userId && days.includes(c.date));
  const reflections = data.reflections.filter((c) => c.userId === userId && days.includes(c.date));
  const habits = data.habits.filter((h) => h.userId === userId);

  const habitStats = habits.map((habit) => {
    const doneDays = days.filter((date) =>
      data.habitLogs.some((l) => l.habitId === habit.id && l.userId === userId && l.date === date && l.done),
    ).length;
    return {
      name: habit.name,
      doneDays,
      totalDays: days.length,
      rate: days.length === 0 ? 0 : Math.round((doneDays / days.length) * 100),
      streak: streakForHabit(data, userId, habit.id, today),
    };
  });

  const moods = [...checkIns.map((c) => c.mood), ...reflections.map((r) => r.mood)];
  const avgMood = moods.length === 0 ? null : Number((moods.reduce((a, b) => a + b, 0) / moods.length).toFixed(1));

  return {
    weekStart,
    weekEnd: today,
    checkInCount: checkIns.length,
    reflectionCount: reflections.length,
    avgMood,
    habitStats,
    recentWins: reflections.map((r) => r.wins).filter(Boolean),
    recentLessons: reflections.map((r) => r.lesson).filter(Boolean),
  };
}

export function parseMood(value: string | undefined): Mood {
  const n = Number(value);
  if (n >= 1 && n <= 5) return n as Mood;
  return 3;
}

export function applySlackImport(
  data: AppData,
  summary: SlackExportSummary,
  userId: string,
  nowIso: string,
): AppData {
  let next = ensureDefaultHabits({ ...data, lastUserId: userId }, userId, nowIso);
  const record: SlackImport = {
    importedAt: nowIso,
    source: summary.source,
    channelCount: summary.channelCount,
    messageCount: summary.messageCount,
    userCount: summary.userCount,
    channels: summary.channels,
    themes: summary.themes,
    commitments: summary.commitments,
  };
  next = { ...next, lastImport: record };

  const habitCandidates = summary.themes
    .map((t) => t.word)
    .filter((word) => word.length >= 2 && word.length <= 10)
    .slice(0, 4);
  for (const name of habitCandidates) {
    if (!DEFAULT_HABITS.includes(name as (typeof DEFAULT_HABITS)[number])) {
      next = addHabit(next, userId, name, nowIso);
    }
  }
  return next;
}
