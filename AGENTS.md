# AGENTS.md

## Cursor Cloud specific instructions

This is a single npm + TypeScript project (`self-transformation`) at the repo root. There is no database, no Docker, and no linter. Dependencies are installed by the environment update script (`npm install`), so you do not need to reinstall on a fresh boot.

### Services / run modes

The codebase ships two run modes sharing the core logic in `src/` (`journal.ts`, `slack-export.ts`, `dates.ts`, `types.ts`):

- Web app (primary, self-contained): `npm run web` → Vite dev server at http://localhost:5173 (`strictPort: true`). State is stored in the browser's `localStorage`. No external services required. Use the "slack0820 のデモを読み込む" button to load built-in demo data — a real Slack export zip is not required.
- Slack Bot (optional): `npm run dev` (`tsx src/index.ts`). It runs in Socket Mode and **throws on startup unless the three Slack tokens are set** (`SLACK_BOT_TOKEN`, `SLACK_SIGNING_SECRET`, `SLACK_APP_TOKEN`; see `requireSlackConfig` in `src/config.ts`). It cannot run offline without a real Slack App + tokens, so it is not suitable for automated verification here. Bot data persists to `data/journal.json`.

### Standard commands (defined in `package.json`)

- Typecheck (used as the static-analysis step; no ESLint/Prettier configured): `npm run typecheck`
- Tests (Vitest, covers `src/**/*.test.ts`): `npm test`
- Build (compiles bot to `dist/` and web to `dist-web/`): `npm run build`
- Web build only: `npm run web:build`; preview built output on port 4173: `npm run web:preview`

CI (`.github/workflows/test.yml`, Node 22) runs `npm install` → `npm test` → `npm run typecheck`.
