const KEY = "self-transformation.v1";

import type { AppData } from "../../src/types.js";
import { emptyData } from "../../src/types.js";

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return {
      checkIns: parsed.checkIns ?? [],
      reflections: parsed.reflections ?? [],
      habits: parsed.habits ?? [],
      habitLogs: parsed.habitLogs ?? [],
      lastUserId: parsed.lastUserId,
      lastImport: parsed.lastImport,
    };
  } catch {
    return emptyData();
  }
}

export function saveData(data: AppData): void {
  localStorage.setItem(KEY, JSON.stringify(data));
}
