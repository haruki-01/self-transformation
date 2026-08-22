import { loadConfig, requireSlackConfig } from "./config.js";
import { createApp } from "./app.js";

async function main() {
  const config = loadConfig();
  requireSlackConfig(config);
  const { slack, startSchedules } = createApp(config);
  await slack.start();
  startSchedules();
  console.log(`Self Transformation が起動しました (timezone=${config.TZ})`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
