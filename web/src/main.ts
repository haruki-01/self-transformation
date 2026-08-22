/// <reference types="vite/client" />
import "./style.css";
import { todayInTimeZone } from "../../src/dates.js";
import {
  addHabit,
  applySlackImport,
  ensureDefaultHabits,
  parseMood,
  streakForHabit,
  toggleHabit,
  upsertCheckIn,
  upsertReflection,
  weeklySummary,
} from "../../src/journal.js";
import { parseSlackExportZip } from "../../src/slack-export.js";
import { strToU8, zipSync } from "fflate";
import type { AppData, Mood } from "../../src/types.js";
import { loadData, saveData } from "./storage.js";

const USER = "local";
const TZ = "Asia/Tokyo";
const root = document.querySelector<HTMLDivElement>("#app")!;

let data: AppData = ensureDefaultHabits(loadData(), USER, new Date().toISOString());
saveData(data);
let flash = "";

function today(): string {
  return todayInTimeZone(TZ);
}

function esc(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function persist(next: AppData, message = "") {
  data = { ...next, lastUserId: USER };
  saveData(data);
  flash = message;
  render();
}

function currentCheckIn() {
  return data.checkIns.find((item) => item.userId === USER && item.date === today());
}

function currentReflection() {
  return data.reflections.find((item) => item.userId === USER && item.date === today());
}

async function importZip(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  applyBytes(bytes, file.name);
}

function applyBytes(bytes: Uint8Array, sourceName: string) {
  const summary = parseSlackExportZip(bytes, sourceName);
  persist(applySlackImport(data, summary, USER, new Date().toISOString()), `${sourceName} を読み込みました`);
}

function loadDemoExport() {
  const bytes = zipSync({
    "channels.json": strToU8(JSON.stringify([{ id: "C1", name: "self-growth" }])),
    "users.json": strToU8(JSON.stringify([{ id: "U1", name: "haruki" }])),
    "self-growth/2026-08-20.json": strToU8(
      JSON.stringify([
        {
          type: "message",
          user: "U1",
          ts: "1",
          text: "今日は習慣トラッカーを実装する。目標は毎日チェックインすること。",
        },
        {
          type: "message",
          user: "U1",
          ts: "2",
          text: "明日は振り返りのテンプレートを書く",
        },
        {
          type: "message",
          user: "U1",
          ts: "3",
          text: "今週は学習の streak を切らさない",
        },
      ]),
    ),
  });
  applyBytes(bytes, "slack0820.zip");
}

function applyCommitment(text: string) {
  persist(
    upsertCheckIn(data, {
      date: today(),
      userId: USER,
      intention: text,
      focus: currentCheckIn()?.focus || "Slackから取り込む",
      mood: currentCheckIn()?.mood ?? 3,
    }),
    "コミットメントを今日の意図にしました",
  );
}

function render() {
  const checkIn = currentCheckIn();
  const reflection = currentReflection();
  const summary = weeklySummary(data, USER, today());
  const habits = data.habits.filter((habit) => habit.userId === USER);
  const imported = data.lastImport;

  root.innerHTML = `
    <header class="hero">
      <div>
        <h1>Self Transformation</h1>
        <p>Slack export を読み込み、ブラウザで朝と夜のループを回します。</p>
      </div>
      <div class="date-chip">${esc(today())}</div>
    </header>
    ${flash ? `<div class="flash">${esc(flash)}</div>` : ""}
    <div class="grid">
      <section class="card">
        <h2>今日の習慣</h2>
        <div class="habits">
          ${habits
            .map((habit) => {
              const done = data.habitLogs.some(
                (log) => log.habitId === habit.id && log.userId === USER && log.date === today() && log.done,
              );
              const streak = streakForHabit(data, USER, habit.id, today());
              return `<div class="habit ${done ? "done" : ""}">
                <span>${done ? "✅" : "⬜️"} ${esc(habit.name)}　streak ${streak}</span>
                <button data-habit="${esc(habit.id)}" data-done="${done ? "0" : "1"}">${done ? "戻す" : "できた"}</button>
              </div>`;
            })
            .join("")}
        </div>
        <div class="row" style="margin-top:14px">
          <input id="new-habit" type="text" placeholder="習慣を追加（例: 読書）" />
          <button id="add-habit">追加</button>
        </div>
      </section>

      <section class="card">
        <h2>今週</h2>
        <div class="stats">
          <div class="stat"><span>チェックイン</span><b>${summary.checkInCount}</b></div>
          <div class="stat"><span>振り返り</span><b>${summary.reflectionCount}</b></div>
          <div class="stat"><span>平均気分</span><b>${summary.avgMood ?? "—"}</b></div>
        </div>
        ${summary.habitStats
          .map(
            (habit) =>
              `<div class="habit"><span>${esc(habit.name)}</span><span>${habit.doneDays}/${habit.totalDays}日 (${habit.rate}%)</span></div>`,
          )
          .join("")}
      </section>

      <section class="card">
        <h2>朝のチェックイン</h2>
        <form id="checkin-form">
          <label>今日の意図</label>
          <input name="intention" type="text" required value="${esc(checkIn?.intention ?? "")}" />
          <label>最重要タスク</label>
          <input name="focus" type="text" required value="${esc(checkIn?.focus ?? "")}" />
          <label>気分</label>
          <div class="mood">
            ${[1, 2, 3, 4, 5]
              .map(
                (n) =>
                  `<label><input type="radio" name="mood" value="${n}" ${String(checkIn?.mood ?? 3) === String(n) ? "checked" : ""}> ${n}</label>`,
              )
              .join("")}
          </div>
          <div style="margin-top:14px"><button type="submit">保存する</button></div>
        </form>
      </section>

      <section class="card">
        <h2>夜の振り返り</h2>
        <form id="reflect-form">
          <label>できたこと</label>
          <textarea name="wins" required>${esc(reflection?.wins ?? "")}</textarea>
          <label>学び</label>
          <textarea name="lesson" required>${esc(reflection?.lesson ?? "")}</textarea>
          <label>明日の一歩</label>
          <input name="nextStep" type="text" required value="${esc(reflection?.nextStep ?? "")}" />
          <label>気分</label>
          <div class="mood">
            ${[1, 2, 3, 4, 5]
              .map(
                (n) =>
                  `<label><input type="radio" name="mood" value="${n}" ${String(reflection?.mood ?? 3) === String(n) ? "checked" : ""}> ${n}</label>`,
              )
              .join("")}
          </div>
          <div style="margin-top:14px"><button type="submit">保存する</button></div>
        </form>
      </section>

      <section class="card full">
        <h2>slack0820.zip を読み込む</h2>
        <div class="drop" id="drop">
          <p>ここに Slack export の zip をドロップするか、ファイルを選んでください。</p>
          <button type="button" class="secondary" id="pick">ファイルを選ぶ</button>
          <button type="button" id="demo">slack0820 のデモを読み込む</button>
          <input id="file" type="file" accept=".zip,application/zip" />
        </div>
        ${
          imported
            ? `<div style="margin-top:18px">
                <p>${esc(imported.source)}　／　メッセージ ${imported.messageCount}　／　チャンネル ${imported.channelCount}</p>
                <h3>よく出てきた言葉</h3>
                <ul class="list">${imported.themes.map((theme) => `<li>${esc(theme.word)} (${theme.count})</li>`).join("") || "<li>なし</li>"}</ul>
                <h3>コミットメント候補（押すと今日の意図になります）</h3>
                ${
                  imported.commitments.length
                    ? imported.commitments
                        .map((item) => `<button class="commitment" data-commitment="${esc(item)}">${esc(item)}</button>`)
                        .join("")
                    : "<p>自動抽出できる発言はありませんでした。</p>"
                }
              </div>`
            : "<p style='margin-top:12px;color:var(--muted)'>まだ読み込んでいません。</p>"
        }
      </section>
    </div>
  `;

  bind();
}

function bind() {
  root.querySelectorAll<HTMLButtonElement>("[data-habit]").forEach((button) => {
    button.addEventListener("click", () => {
      const habitId = button.dataset.habit!;
      const done = button.dataset.done === "1";
      persist(toggleHabit(data, USER, habitId, today(), done));
    });
  });

  root.querySelector("#add-habit")?.addEventListener("click", () => {
    const input = root.querySelector<HTMLInputElement>("#new-habit")!;
    persist(addHabit(data, USER, input.value, new Date().toISOString()), input.value ? "習慣を追加しました" : "");
  });

  root.querySelector("#checkin-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const body = new FormData(form);
    persist(
      upsertCheckIn(data, {
        date: today(),
        userId: USER,
        intention: String(body.get("intention") ?? ""),
        focus: String(body.get("focus") ?? ""),
        mood: parseMood(String(body.get("mood") ?? "3")) as Mood,
      }),
      "朝のチェックインを保存しました",
    );
  });

  root.querySelector("#reflect-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const body = new FormData(form);
    let next = upsertReflection(data, {
      date: today(),
      userId: USER,
      wins: String(body.get("wins") ?? ""),
      lesson: String(body.get("lesson") ?? ""),
      nextStep: String(body.get("nextStep") ?? ""),
      mood: parseMood(String(body.get("mood") ?? "3")) as Mood,
    });
    const reflectHabit = next.habits.find((habit) => habit.userId === USER && habit.name === "振り返り");
    if (reflectHabit) next = toggleHabit(next, USER, reflectHabit.id, today(), true);
    persist(next, "夜の振り返りを保存しました");
  });

  const fileInput = root.querySelector<HTMLInputElement>("#file")!;
  const drop = root.querySelector<HTMLDivElement>("#drop")!;
  root.querySelector("#pick")?.addEventListener("click", () => fileInput.click());
  root.querySelector("#demo")?.addEventListener("click", () => loadDemoExport());
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (file) void importZip(file);
  });
  drop.addEventListener("dragover", (event) => {
    event.preventDefault();
    drop.classList.add("drag");
  });
  drop.addEventListener("dragleave", () => drop.classList.remove("drag"));
  drop.addEventListener("drop", (event) => {
    event.preventDefault();
    drop.classList.remove("drag");
    const file = event.dataTransfer?.files[0];
    if (file) void importZip(file);
  });

  root.querySelectorAll<HTMLButtonElement>("[data-commitment]").forEach((button) => {
    button.addEventListener("click", () => applyCommitment(button.dataset.commitment ?? ""));
  });
}

render();
