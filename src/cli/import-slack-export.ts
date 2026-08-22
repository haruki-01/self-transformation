import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { formatImportSummary, parseSlackExportZip } from "../slack-export.js";

const input = process.argv[2] ?? "data/slack0820.zip";
const path = resolve(input);

if (!existsSync(path)) {
  console.error(`zip が見つかりません: ${path}`);
  console.error("使い方: npm run import -- data/slack0820.zip");
  process.exit(1);
}

const summary = parseSlackExportZip(new Uint8Array(readFileSync(path)), path);
console.log(formatImportSummary(summary));
