import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import type { AppData } from "./types.js";
import { emptyData } from "./types.js";

export class JsonStore {
  constructor(private readonly filePath: string) {}

  load(): AppData {
    if (!existsSync(this.filePath)) {
      return emptyData();
    }
    const raw = readFileSync(this.filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return {
      checkIns: parsed.checkIns ?? [],
      reflections: parsed.reflections ?? [],
      habits: parsed.habits ?? [],
      habitLogs: parsed.habitLogs ?? [],
      lastUserId: parsed.lastUserId,
      lastImport: parsed.lastImport,
    };
  }

  save(data: AppData): void {
    mkdirSync(dirname(this.filePath), { recursive: true });
    writeFileSync(this.filePath, JSON.stringify(data, null, 2), "utf8");
  }
}

export function storePath(dataDir: string): string {
  return join(dataDir, "journal.json");
}
