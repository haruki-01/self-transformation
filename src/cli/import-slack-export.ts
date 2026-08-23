import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { formatImportSummary, parseSlackExportZip } from "../slack-export.js";

const candidates = process.argv[2]
  ? [process.argv[2]]
  : ["fixtures/slack0820.zip", "data/slack0820.zip", "web/public/slack0820.zip"];

const path = candidates.map((item) => resolve(item)).find((item) => existsSync(item));

if (!path) {
  console.error("zip が見つかりません。次のいずれかを置いてください:");
  for (const item of candidates) console.error(`- ${item}`);
  console.error("使い方: npm run import -- fixtures/slack0820.zip");
  process.exit(1);
}

const summary = parseSlackExportZip(new Uint8Array(readFileSync(path)), path);
console.log(formatImportSummary(summary));
