import { config as loadEnv } from "dotenv";
import { z } from "zod";

loadEnv();

const EnvSchema = z.object({
  SLACK_BOT_TOKEN: z.string().min(1).optional(),
  SLACK_SIGNING_SECRET: z.string().min(1).optional(),
  SLACK_APP_TOKEN: z.string().min(1).optional(),
  SLACK_NOTIFY_CHANNEL: z.string().optional().default(""),
  TZ: z.string().default("Asia/Tokyo"),
  CHECKIN_CRON: z.string().default("0 7 * * *"),
  REFLECT_CRON: z.string().default("0 21 * * 1-5"),
  WEEKLY_CRON: z.string().default("0 18 * * 5"),
  DATA_DIR: z.string().default("./data"),
  PORT: z.coerce.number().default(3000),
});

export type AppConfig = z.infer<typeof EnvSchema>;

export function loadConfig(overrides: Record<string, string | undefined> = {}): AppConfig {
  return EnvSchema.parse({ ...process.env, ...overrides });
}

export function requireSlackConfig(config: AppConfig): {
  SLACK_BOT_TOKEN: string;
  SLACK_SIGNING_SECRET: string;
  SLACK_APP_TOKEN: string;
} {
  const missing = ["SLACK_BOT_TOKEN", "SLACK_SIGNING_SECRET", "SLACK_APP_TOKEN"].filter(
    (key) => !config[key as keyof AppConfig],
  );
  if (missing.length > 0) {
    throw new Error(
      `Slack の認証情報が不足しています: ${missing.join(", ")}。.env.example をコピーして設定してください。`,
    );
  }
  return {
    SLACK_BOT_TOKEN: config.SLACK_BOT_TOKEN!,
    SLACK_SIGNING_SECRET: config.SLACK_SIGNING_SECRET!,
    SLACK_APP_TOKEN: config.SLACK_APP_TOKEN!,
  };
}
