import { describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { JsonStore } from "../src/store.js";
import { emptyData } from "../src/types.js";

describe("store", () => {
  it("round-trips json data", () => {
    const dir = mkdtempSync(join(tmpdir(), "st-"));
    const store = new JsonStore(join(dir, "journal.json"));
    const data = emptyData();
    data.lastUserId = "U1";
    store.save(data);
    const loaded = store.load();
    expect(loaded.lastUserId).toBe("U1");
    expect(JSON.parse(readFileSync(join(dir, "journal.json"), "utf8")).lastUserId).toBe("U1");
  });
});
