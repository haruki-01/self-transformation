export type Mood = 1 | 2 | 3 | 4 | 5;

export interface CheckIn {
  date: string;
  userId: string;
  intention: string;
  focus: string;
  mood: Mood;
  createdAt: string;
}

export interface Reflection {
  date: string;
  userId: string;
  wins: string;
  lesson: string;
  nextStep: string;
  mood: Mood;
  createdAt: string;
}

export interface Habit {
  id: string;
  userId: string;
  name: string;
  createdAt: string;
}

export interface HabitLog {
  habitId: string;
  userId: string;
  date: string;
  done: boolean;
}

export interface AppData {
  checkIns: CheckIn[];
  reflections: Reflection[];
  habits: Habit[];
  habitLogs: HabitLog[];
  lastUserId?: string;
  lastImport?: SlackImport;
}

export interface SlackImport {
  importedAt: string;
  source: string;
  channelCount: number;
  messageCount: number;
  userCount: number;
  channels: { name: string; messageCount: number }[];
  themes: { word: string; count: number }[];
  commitments: string[];
}

export function emptyData(): AppData {
  return { checkIns: [], reflections: [], habits: [], habitLogs: [], lastUserId: undefined };
}

export const DEFAULT_HABITS = ["運動", "学習", "睡眠7時間", "振り返り"] as const;
