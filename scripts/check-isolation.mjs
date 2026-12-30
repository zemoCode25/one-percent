// Two-user check (`npm run test:isolation`): runs the app's real reads and
// Server Actions as two temporary users, with the second one attacking the
// first one's rows by id. Uses the database in .env.development.local and
// deletes both users (and so all their rows) at the end.
import nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";
import { build } from "esbuild";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

if (process.env.VERCEL) throw new Error("Local only");
nextEnv.loadEnvConfig(process.cwd(), true);
const sql = neon(process.env.DATABASE_URL);

// Bundle the app code with stand-ins for Next and for "who is signed in".
const T = "./src/app/(tabs)";
const stubs = {
  "server-only": "",
  "next/cache": "export const revalidatePath = () => {};",
  "@/lib/session": "export const requireAuth = async () => globalThis.__user;",
  "next/headers": "export const cookies = async () => new Map();",
  "better-auth/next-js": "export const nextCookies = () => ({ id: 'next-cookies' });",
};
const out = path.resolve("node_modules/.cache/isolation.mjs");
mkdirSync(path.dirname(out), { recursive: true });
await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * as todo from "${T}/todo-actions";
      export * as event from "${T}/calendar/event-actions";
      export * as session from "${T}/train/session-actions";
      export * as settings from "${T}/train/settings-actions";
      export * as share from "${T}/train/share-actions";
      export * from "./src/lib/todos";
      export * from "./src/lib/activity-reads";
      export * from "./src/lib/calendar-reads";
      export * from "./src/lib/progress-reads";
      export * from "./src/lib/session-reads";
      export * from "./src/lib/training-reads";
      export * as push from "${T}/push-actions";
      export { getAuth } from "./src/lib/auth";
      export { queueReminders } from "./src/lib/reminder-plan";
      export { sendReminder, sendRestDone } from "./src/lib/reminder-send";
      export { parseTarget, setRestAlert, snoozeReminder } from "./src/lib/push-writes";
      export { addDays, localDate } from "./src/lib/day";`,
  },
  bundle: true,
  platform: "node",
  format: "esm",
  packages: "external",
  outfile: out,
  logLevel: "error",
  plugins: [
    {
      name: "stubs",
      setup(b) {
        b.onResolve({ filter: /^(server-only|next\/cache|next\/headers|better-auth\/next-js|@\/lib\/session)$/ }, (a) => ({ path: a.path, namespace: "stub" }));
        b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: stubs[a.path] }));
      },
    },
  ],
});
const app = await import(pathToFileURL(out).href);
rmSync(out);

let failed = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  ${detail}`}`);
};
const form = (o) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, String(v));
  return f;
};
const as = (user) => (globalThis.__user = user);
const run = `iso-${Date.now()}`;
const A = { id: `${run}-a`, timeZone: "Asia/Manila", weightUnit: "kg" };
const B = { id: `${run}-b`, timeZone: "America/New_York", weightUnit: "kg" };
const today = app.localDate(A.timeZone);

/** Everything a user owns, as text, to prove nothing about it changed. */
async function rowsOf(user) {
  const own = ["exercises", "program_exercises", "workout_schedule", "workout_sessions", "todo_series", "todos", "events", "goals", "daily_activity", "push_subscriptions", "reminder_deliveries", "rest_timers"];
  const viaSession = ["session_exercises", "workout_sets"];
  return JSON.stringify(
    await Promise.all([
      ...own.map((t) => sql.query(`select to_jsonb(t) j from ${t} t where user_id = $1 order by to_jsonb(t)::text`, [user.id])),
      ...viaSession.map((t) =>
        sql.query(`select to_jsonb(t) j from ${t} t join workout_sessions s on s.id = t.session_id where s.user_id = $1 order by t.id`, [user.id]),
      ),
    ]),
  );
}
const readAll = async (user) =>
  JSON.stringify([
    await app.getTodayTodos(user),
    await app.getActivity(user),
    await app.getCalendarRange(user, today, today),
    await app.getTrainingSetup(user),
    await app.getTrainingProgress(user),
    await app.getWorkoutRecords(user),
    await app.getTaskProgress(user),
    await app.getActiveSessionSummary(user),
    await app.getTrainPageData(user),
    await app.getTodayWorkoutStatus(user),
  ]);

const taskForm = (title, extra = {}) =>
  form({ title, category: "", priority: "medium", dueDate: today, dueTime: "", startTime: "", endTime: "", notes: "", amount: "", repeat: "none", ...extra });
const eventForm = (title, extra = {}) =>
  form({ title, date: today, allDay: "on", startTime: "", endTime: "", repeat: "none", color: "sage", notes: "", ...extra });

try {
  const ids = {};
  for (const u of [A, B]) {
    await sql`insert into users (id, name, email) values (${u.id}, 'Temp', ${`${u.id}@example.invalid`})`;
    const ex = await sql`insert into exercises (user_id, name, slug, "group", target_sets, target_reps, target_weight_kg, sort_order)
      values (${u.id}, ${`SECRET-${u.id}`}, 'press', 'upper', 2, 8, 50, 1), (${u.id}, 'Second', 'row', 'upper', 2, 8, 50, 2) returning id`;
    ids[u.id] = ex.map((e) => e.id);
    await sql`insert into goals (user_id, type, period, target) values (${u.id}, 'workout_sessions', 'week', 5), (${u.id}, 'todos_completed', 'week', 35)`;
  }
  // Better Auth's own lookups when someone signs in and on every page after it.
  const { internalAdapter: auth } = await app.getAuth().$context;
  await sql`insert into auth_accounts (id, user_id, provider_id, account_id) values (${A.id}, ${A.id}, 'google', ${A.id})`;
  await sql`insert into auth_sessions (id, user_id, token, expires_at) values (${A.id}, ${A.id}, ${A.id}, now() + interval '1 day')`;
  const thrown = (e) => ({ thrown: e.message });
  const bySession = await auth.findSession(A.id).catch(thrown);
  check("sign-in: a session finds its user", bySession?.user?.id === A.id, JSON.stringify(bySession));
  const byAccount = await auth.findAccountOwnerByKey({ providerId: "google", accountId: A.id }).catch(thrown);
  check("sign-in: a Google account finds its user", byAccount?.user?.id === A.id, JSON.stringify(byAccount));
  const byEmail = await auth.findUserByEmail(`${A.id}@example.invalid`, { includeAccounts: true }).catch(thrown);
  check("sign-in: an email finds the user and their account", byEmail?.user?.id === A.id && byEmail.accounts.length === 1, JSON.stringify(byEmail));
  const stranger = await auth.findUserByEmail(`${run}-c@example.invalid`, { includeAccounts: true }).catch(thrown);
  check("sign-in: a new email finds nobody", stranger === null, JSON.stringify(stranger));

  const [exA, exA2] = ids[A.id];
  const [exB] = ids[B.id];

  // The first user fills an account, which also proves the normal paths work.
  as(A);
  const ok = async (name, p) => {
    const r = await p;
    check(`A: ${name}`, r?.ok === true, JSON.stringify(r));
    return r;
  };
  await ok("set schedule", app.settings.upsertSchedule(Array(7).fill("upper")));
  await ok("set program", app.settings.updateProgram("upper", [exA]));
  await ok("set rest times", app.settings.updateRestTimes([{ id: exA, seconds: 90 }, { id: exA2, seconds: 45 }]));
  const rests = await sql`select default_rest_seconds s from exercises where user_id = ${A.id} order by id`;
  check("A: rest times saved", rests.map((r) => r.s).join() === "90,45", JSON.stringify(rests));
  await ok("add task", app.todo.createTodo(undefined, taskForm("SECRET task")));
  await ok("add second task", app.todo.createTodo(undefined, taskForm("SECRET done")));
  await ok("add repeating task", app.todo.createTodo(undefined, taskForm("SECRET series", { repeat: "daily" })));
  await ok("add event", app.event.createEvent(eventForm("SECRET event")));
  const [todo, doneTodo] = (await sql`select id from todos where user_id = ${A.id} order by id`).map((r) => r.id);
  const [{ id: series }] = await sql`select id from todo_series where user_id = ${A.id}`;
  const [{ id: event }] = await sql`select id from events where user_id = ${A.id}`;
  await ok("complete task", app.todo.completeTodo(doneTodo));
  await ok("complete turn", app.todo.setTurnDone(series, today, true));
  const started = await ok("start workout", app.session.startSession("upper"));
  await ok("log set", app.session.logSet({ sessionId: started.sessionId, exerciseId: exA, reps: 8, weightKg: 77.5, restSeconds: 120, toFailure: false }));
  const [act] = await sql`select todos_completed from daily_activity where user_id = ${A.id}`;
  check("A: rollup counts 2 tasks", act?.todos_completed === 2, JSON.stringify(act));

  // Notifications: a phone, reminders for tomorrow, and a rest, with a fake
  // queue and a fake push service.
  const tomorrow = app.addDays(today, 1);
  const phone = (u) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${u.id}`, p256dh: "key", auth: "auth" });
  // The automatic ones have their own checks below.
  await ok("turn bill alerts off", app.push.setAlert("bills", false));
  await ok("turn streak alerts off", app.push.setAlert("streak", false));
  const jobs = [];
  const queue = async (list) => void jobs.push(...list);
  const pushed = [];
  const send = async (userId, message, options) => (pushed.push({ userId, message, options }), 1);
  await ok("turn notifications on", app.push.subscribePush(phone(A)));
  const spoofed = await app.push.subscribePush({ ...phone(A), endpoint: "https://googleapis.com.evil.example/x" });
  check("A: other addresses aren't accepted as a phone", spoofed.ok === false);
  await ok("add event with reminders", app.event.createEvent(eventForm("SECRET meeting", { date: tomorrow, startTime: "12:00", endTime: "13:00", reminders: "10,60" })));
  await ok("add task with a reminder", app.todo.createTodo(undefined, taskForm("SECRET call", { dueDate: tomorrow, dueTime: "15:00", reminders: "30" })));
  await ok("add bill with a reminder", app.todo.createTodo(undefined, taskForm("SECRET rent", { dueDate: tomorrow, category: "Bills", amount: "10", repeat: "monthly", reminders: "0" })));
  const bad = await app.event.createEvent(eventForm("x", { reminders: "7" }));
  check("A: a reminder that isn't on offer is refused", bad.ok === false, JSON.stringify(bad));
  check("A: queues 4 reminders", (await app.queueReminders({ userId: A.id }, queue)) === 4 && jobs.length === 4, JSON.stringify(jobs));
  check("A: planning again queues nothing", (await app.queueReminders({ userId: A.id }, queue)) === 0 && jobs.length === 4);
  const due = await sql`select id, kind, item_id, date::text date, to_char(fire_at at time zone 'Asia/Manila', 'YYYY-MM-DD HH24:MI') at from reminder_deliveries where user_id = ${A.id} order by fire_at`;
  check(
    "A: at the right local times",
    JSON.stringify(due.map((d) => `${d.kind} ${d.at}`)) === JSON.stringify([`series ${tomorrow} 09:00`, `event ${tomorrow} 11:00`, `event ${tomorrow} 11:50`, `task ${tomorrow} 14:30`]),
    JSON.stringify(due),
  );
  const at = (hm) => new Date(`${tomorrow}T${hm}:00+08:00`);
  const [bill, early, stale, call] = due;
  const target = (d) => ({ kind: d.kind, id: d.item_id, date: d.date });

  // Sent once, even when the queue calls twice at the same time.
  const twice = await Promise.all([app.sendReminder(early.id, send, at("11:00")), app.sendReminder(early.id, send, at("11:00"))]);
  check("A: a reminder is sent once", twice.filter(Boolean).length === 1 && pushed.length === 1, JSON.stringify([twice, pushed]));
  check("A: it says when", pushed[0]?.userId === A.id && pushed[0].message.title === "SECRET meeting" && pushed[0].message.body === "In 1 hr · 12:00–13:00", JSON.stringify(pushed));
  const broken = await app.sendReminder(bill.id, async () => { throw new Error("push service down"); }, at("09:00")).catch(() => "threw");
  check("A: a failed push can be tried again", broken === "threw" && (await app.sendReminder(bill.id, send, at("09:00"))) === true);
  check("A: a bill on its day can be marked paid", pushed.at(-1).message.reminder.canComplete === true, JSON.stringify(pushed.at(-1)));
  // Moved, done and deleted things don't notify.
  await ok("move the event", app.event.updateEvent(eventForm("SECRET meeting", { id: early.item_id, date: tomorrow, startTime: "18:00", endTime: "19:00", reminders: "10" })));
  check("A: a moved event doesn't notify at the old time", (await app.sendReminder(stale.id, send, at("11:50"))) === false);
  check("A: but at the new one", (await app.queueReminders({ userId: A.id }, queue)) === 1);
  await ok("finish the call", app.todo.completeTodo(call.item_id));
  check("A: a done task doesn't notify", (await app.sendReminder(call.id, send, at("14:30"))) === false);
  check("A: nothing to snooze once it's done", (await app.snoozeReminder(A, target(call), queue)) === false);
  await app.todo.uncompleteTodo(call.item_id);
  check("A: snoozes", (await app.snoozeReminder(A, target(call), queue)) === true);
  const [again] = await sql`select id, round(extract(epoch from fire_at - now()) / 60)::int mins from reminder_deliveries where user_id = ${A.id} and snoozed`;
  check("A: for 10 minutes, and it's sent then", again.mins === 10 && (await app.sendReminder(again.id, send)) === true, JSON.stringify(again));
  const failedQueue = await app.snoozeReminder(A, target(call), async () => { throw new Error("queue down"); }).catch(() => "threw");
  const [{ n: snoozes }] = await sql`select count(*)::int n from reminder_deliveries where user_id = ${A.id} and snoozed`;
  check("A: a reminder the queue refused isn't kept", failedQueue === "threw" && snoozes === 1, JSON.stringify([failedQueue, snoozes]));

  // Automatic ones, planned as if it were 8:00 today: an unpaid bill the day
  // before (its own reminder covers the day itself), and two evenings' streak.
  await ok("turn bill alerts on", app.push.setAlert("bills", true));
  await ok("turn streak alerts on", app.push.setAlert("streak", true));
  check("A: an unknown alert is refused", (await app.push.setAlert("weightUnit", true)).ok === false);
  const morning = new Date(`${today}T08:00:00+08:00`);
  const known = due.map((d) => d.id);
  check("A: queues the automatic ones once", (await app.queueReminders({ userId: A.id, now: morning }, queue)) === 3 && (await app.queueReminders({ userId: A.id, now: morning }, queue)) === 0);
  const auto = (await sql`select id, kind, item_id, date::text date, to_char(fire_at at time zone 'Asia/Manila', 'YYYY-MM-DD HH24:MI') at from reminder_deliveries where user_id = ${A.id} and not snoozed order by fire_at`).filter(
    (d) => !known.includes(d.id) && (d.kind === "streak" || d.kind === "series"),
  );
  check(
    "A: at 9:00 and 20:00",
    JSON.stringify(auto.map((d) => `${d.kind} ${d.at}`)) === JSON.stringify([`series ${today} 09:00`, `streak ${today} 20:00`, `streak ${tomorrow} 20:00`]),
    JSON.stringify(auto),
  );
  const [rent, tonight, nextNight] = auto;
  const nine = new Date(`${today}T09:00:00+08:00`);
  await ok("pay the bill early", app.todo.setTurnDone(rent.item_id, tomorrow, true));
  check("A: a paid bill doesn't notify", (await app.sendReminder(rent.id, send, nine)) === false);
  await ok("mark it unpaid", app.todo.setTurnDone(rent.item_id, tomorrow, false));
  await app.push.setAlert("bills", false);
  check("A: nor with bill alerts off", (await app.sendReminder(rent.id, send, nine)) === false);
  await app.push.setAlert("bills", true);
  check("A: an unpaid one does", (await app.sendReminder(rent.id, send, nine)) === true);
  const paid = pushed.at(-1).message;
  check("A: due tomorrow, and can be paid from there", paid.body === "Due tomorrow" && paid.reminder.canComplete && paid.reminder.bill, JSON.stringify(paid));
  check("A: no streak nudge once something is done", (await app.sendReminder(tonight.id, send, new Date(`${today}T20:00:00+08:00`))) === false);
  await app.push.setAlert("streak", false);
  check("A: nor with streak alerts off", (await app.sendReminder(nextNight.id, send, at("20:00"))) === false);
  await app.push.setAlert("streak", true);
  await sql`update workout_sessions set date = ${tomorrow} where id = ${started.sessionId}`;
  check("A: nor during a workout", (await app.sendReminder(nextNight.id, send, at("20:00"))) === false);
  await sql`update workout_sessions set date = ${today} where id = ${started.sessionId}`;
  await app.settings.upsertSchedule(Array(7).fill(null));
  check("A: nor on a rest day", (await app.sendReminder(nextNight.id, send, at("20:00"))) === false);
  await app.settings.upsertSchedule(Array(7).fill("upper"));
  const nudges = await Promise.all([app.sendReminder(nextNight.id, send, at("20:00")), app.sendReminder(nextNight.id, send, at("20:00"))]);
  check("A: otherwise one streak nudge", nudges.filter(Boolean).length === 1 && pushed.at(-1).message.title === "Keep your 1-day streak", JSON.stringify([nudges, pushed.at(-1)]));

  // Rest alerts: only the latest one goes out, and only once.
  const restFor = (endsAt) => ({ endpoint: phone(A).endpoint, sessionId: started.sessionId, endsAt });
  const first = Date.now() + 60_000;
  const next = Date.now() + 1_500;
  jobs.length = pushed.length = 0;
  check("A: sets a rest alert, then a sooner one", (await app.setRestAlert(A, restFor(first), queue)) && (await app.setRestAlert(A, restFor(next), queue)) && jobs.length === 2);
  check("A: the replaced rest is dropped", (await app.sendRestDone(A.id, first, send)) === false);
  const rang = await Promise.all([app.sendRestDone(A.id, next, send), app.sendRestDone(A.id, next, send)]);
  check("A: rest done is sent once, not early", rang.filter(Boolean).length === 1 && pushed.length === 1 && Date.now() >= next, JSON.stringify([rang, pushed]));
  await app.setRestAlert(A, restFor(Date.now() + 60_000), queue);
  await app.setRestAlert(A, { endsAt: null }, queue);
  check("A: a skipped rest is forgotten", (await sql`select 1 from rest_timers where user_id = ${A.id}`).length === 0);
  const tooLong = await app.setRestAlert(A, restFor(Date.now() + 9_999_999), queue);
  check("A: a rest longer than an hour is refused", tooLong === false);
  await app.setRestAlert(A, restFor(first), queue);
  jobs.length = pushed.length = 0;

  // The second user sees nothing of it...
  as(B);
  const seen = await readAll(B);
  check("B: no page data contains A's rows", !seen.includes(A.id) && !/SECRET (task|done|series|event|meeting|call|rent)/.test(seen) && !seen.includes("77.5"));
  check("control: A's own page data does", /SECRET task/.test(await readAll(A)));

  // ...and can't change it, whatever ids are sent.
  const before = await rowsOf(A);
  const attack = async (name, p) => {
    const r = await p.catch((e) => ({ thrown: e.message }));
    check(`B: ${name} leaves A unchanged`, (await rowsOf(A)) === before, JSON.stringify(r));
    return r;
  };
  await attack("complete task", app.todo.completeTodo(todo));
  await attack("reopen task", app.todo.uncompleteTodo(doneTodo));
  await attack("delete task", app.todo.deleteTodo(todo));
  await attack("edit task", app.todo.updateTodo(undefined, taskForm("hacked", { id: todo })));
  await attack("turn task into series", app.todo.updateTodo(undefined, taskForm("hacked", { id: todo, repeat: "daily" })));
  await attack("edit series", app.todo.updateTodo(undefined, taskForm("hacked", { seriesId: series, turnDate: today, repeat: "daily" })));
  await attack("stop series", app.todo.updateTodo(undefined, taskForm("hacked", { seriesId: series, turnDate: today })));
  await attack("tick series turn", app.todo.setTurnDone(series, today, true));
  await attack("untick series turn", app.todo.setTurnDone(series, today, false));
  await attack("delete series", app.todo.deleteSeries(series));
  await attack("edit event", app.event.updateEvent(eventForm("hacked", { id: event })));
  await attack("delete event", app.event.deleteEvent(event));
  await attack("snooze A's reminder", app.snoozeReminder(B, target(call), queue));
  await attack("snooze A's reminder in the app", app.push.snoozeItem(target(call)));
  await attack("switch own alerts", app.push.setAlert("bills", false));
  await app.push.setAlert("streak", false);
  await attack("turn A's phone off", app.push.unsubscribePush(phone(A).endpoint));
  await attack("rest alert for A's workout on A's phone", app.setRestAlert(B, restFor(first), queue));
  await app.push.subscribePush(phone(B));
  await attack("rest alert for A's workout on own phone", app.setRestAlert(B, { ...restFor(first), endpoint: phone(B).endpoint }, queue));
  await attack("skip A's rest", app.setRestAlert(B, { endsAt: null }, queue));
  await attack("plan own reminders", app.queueReminders({ userId: B.id }, queue));
  check("B: none of that queued anything", jobs.length === 0, JSON.stringify(jobs));
  await app.push.setAlert("streak", true);
  await attack("plan own streak checks", app.queueReminders({ userId: B.id, now: morning }, queue));
  check("B: gets their own, at the same times as A", jobs.length === 2, JSON.stringify(jobs));
  await attack("log set in session", app.session.logSet({ sessionId: started.sessionId, exerciseId: exB, reps: 1, weightKg: 1, restSeconds: 1, toFailure: false }));
  const [{ id: setA }] = await sql`select w.id from workout_sets w join workout_sessions s on s.id = w.session_id where s.user_id = ${A.id}`;
  await attack("delete set", app.session.deleteSet(setA));
  await attack("add exercise to session", app.session.addSessionExercise(started.sessionId, exB));
  await attack("cancel session", app.session.cancelSession(started.sessionId));
  const closedByB = await attack("close session", app.session.closeSession(started.sessionId));
  check("B: closing A's workout shows nothing of it", closedByB.workout === null, JSON.stringify(closedByB));
  await attack("change target", app.settings.updateExerciseTarget({ id: exA, sets: 9, reps: 9, kg: 9, stepKg: 1 }));
  await attack("change rest times", app.settings.updateRestTimes([{ id: exA, seconds: 30 }]));
  await attack("change goals", app.settings.updateGoals({ workouts: 2, todos: 10 }));
  await attack("change unit", app.settings.setWeightUnit("lb"));
  await attack("change schedule", app.settings.upsertSchedule(Array(7).fill("upper")));

  // Nor use A's exercises in lists of their own.
  const refused = async (name, p) => {
    const r = await p;
    check(`B: ${name} is refused`, r.ok === false, JSON.stringify(r));
  };
  await refused("A's exercise in program", app.settings.updateProgram("upper", [exA2]));
  await refused("A's exercise in today's plan", app.session.updateTodayPlan("upper", [{ exerciseId: exA2, skipped: false, added: true }]));
  await app.settings.updateProgram("upper", [exB]);
  const mine = await app.session.startSession("upper");
  check("B: own workout starts while A's is running", mine.ok && mine.sessionId !== started.sessionId, JSON.stringify(mine));
  await refused("A's exercise in own session", app.session.addSessionExercise(mine.sessionId, exA2));
  await refused("a set for A's exercise", app.session.logSet({ sessionId: mine.sessionId, exerciseId: exA2, reps: 1, weightKg: 1, restSeconds: 1, toFailure: false }));

  await refused("rest time for A's exercise", app.settings.updateRestTimes([{ id: exB, seconds: 60 }, { id: exA2, seconds: 60 }]));

  // A new exercise belongs to whoever made it; the same name is fine for someone else.
  const fresh = { name: "Hack Squat", group: "lower", section: null, sets: 3, reps: 10, kg: 62.5, stepKg: 5, restSeconds: 90 };
  const created = await app.settings.createExercise(fresh);
  const [row] = await sql`select user_id, name, slug, "group", section, target_sets, target_reps, target_weight_kg::float kg, weight_step_kg::float step, default_rest_seconds rest, sort_order from exercises where id = ${created.id ?? -1}`;
  check(
    "B: creates an exercise with every option",
    created.ok && JSON.stringify(Object.values(row)) === JSON.stringify([B.id, "Hack Squat", "hack-squat", "lower", null, 3, 10, 62.5, 5, 90, 3]),
    JSON.stringify([created, row]),
  );
  await refused("a second exercise with the same name", app.settings.createExercise({ ...fresh, name: "hack  squat" }));
  await refused("an exercise without a name", app.settings.createExercise({ ...fresh, name: " " }));
  check("B: uses the new exercise in own session", (await app.session.addSessionExercise(mine.sessionId, created.id)).ok);
  check("B: uses the new exercise in own program", (await app.settings.updateProgram("lower", [created.id])).ok);
  check("A: can't see B's exercise", !(await app.getTrainingSetup(A)).exercises.some((e) => e.id === created.id));
  check("A unchanged by B's new exercise", (await rowsOf(A)) === before);

  // A set logged by accident can be deleted, twice without harm.
  const oops = await app.session.logSet({ sessionId: mine.sessionId, exerciseId: exB, reps: 9, weightKg: 20, restSeconds: 60, toFailure: false });
  const gone = [await app.session.deleteSet(oops.set?.id), await app.session.deleteSet(oops.set?.id)];
  check("B: deletes own set", gone.every((r) => r.ok) && (await sql`select 1 from workout_sets where id = ${oops.set.id}`).length === 0, JSON.stringify(gone));

  // Cancelling deletes the session and its sets, and counts nothing.
  await app.session.logSet({ sessionId: mine.sessionId, exerciseId: exB, reps: 5, weightKg: 20, restSeconds: 60, toFailure: false });
  const cancelled = await app.session.cancelSession(mine.sessionId);
  const left = await sql`select (select count(*) from workout_sessions where id = ${mine.sessionId})::int s, (select count(*) from workout_sets where session_id = ${mine.sessionId})::int w,
    (select count(*) from daily_activity where user_id = ${B.id} and sets_logged > 0)::int d`;
  check("B: cancelling deletes the workout and its sets", cancelled.ok && left[0].s === 0 && left[0].w === 0 && left[0].d === 0, JSON.stringify([cancelled, left]));

  // Both can have the same day in their own rollup, and finish normally.
  await app.todo.createTodo(undefined, taskForm("B task"));
  const [{ id: bTodo }] = await sql`select id from todos where user_id = ${B.id} and title = 'B task'`;
  await app.todo.completeTodo(bTodo);
  check("B: has a rollup of their own", (await sql`select 1 from daily_activity where user_id = ${B.id}`).length > 0);
  check("A unchanged after everything B did", (await rowsOf(A)) === before);
  as(A);
  const closed = await app.session.closeSession(started.sessionId);
  check("A: finishes the workout and gets its result", closed.ok && closed.setCount === 1 && closed.workout?.id === started.sessionId, JSON.stringify(closed));
  const retried = await app.session.closeSession(started.sessionId);
  as(B);
  const retriedB = await app.session.closeSession(started.sessionId);
  as(A);
  check("A: finishing again gives the same result, and B none", retried.workout?.id === started.sessionId && retriedB.workout === null, JSON.stringify([retried, retriedB]));
  // Finished workouts and tasks show on their owner's progress pages only.
  const [trainA, trainB, tasksA, tasksB] = await Promise.all([app.getTrainingProgress(A), app.getTrainingProgress(B), app.getTaskProgress(A), app.getTaskProgress(B)]);
  check("A: the workout is in own history and records", trainA.history.length === 1 && trainA.records[0]?.weight === 77.5 && trainA.weeks.weeks.at(-1).sets === 1, JSON.stringify(trainA.history));
  check("B: it isn't in theirs", trainB.history.length === 0 && trainB.records.length === 0 && trainB.weeks.weeks.at(-1).sets === 0, JSON.stringify(trainB.history));
  // The same for Workout records and for sharing the last workout from Train.
  const [recordsA, recordsB] = await Promise.all([app.getWorkoutRecords(A), app.getWorkoutRecords(B)]);
  check("A: the workout is in own workout records", recordsA.workouts.length === 1 && recordsA.records.length === 1, JSON.stringify(recordsA));
  check("B: their workout records are empty", recordsB.workouts.length === 0 && recordsB.records.length === 0, JSON.stringify(recordsB));
  const sharedA = await app.share.loadLatestWorkout();
  as(B);
  const sharedB = await app.share.loadLatestWorkout();
  as(A);
  check("A shares own workout, B has none to share", sharedA.ok && sharedA.workout.id === started.sessionId && !sharedB.ok, JSON.stringify([sharedA, sharedB]));
  check("A and B: finished tasks count for their owner", tasksA.breakdown.total === 2 && tasksB.breakdown.total === 1, JSON.stringify([tasksA.breakdown, tasksB.breakdown]));
  const late = await app.session.deleteSet(setA);
  check("A: a finished workout keeps its sets", !late.ok && (await sql`select 1 from workout_sets where id = ${setA}`).length === 1, JSON.stringify(late));
  await app.session.cancelSession(started.sessionId);
  check("A: cancelling can't delete a finished workout", (await sql`select 1 from workout_sessions where id = ${started.sessionId}`).length === 1);
} finally {
  // Workouts and programs first: they refer to the user's exercises.
  await sql`delete from workout_sessions where user_id in (${A.id}, ${B.id})`;
  await sql`delete from program_exercises where user_id in (${A.id}, ${B.id})`;
  await sql`delete from users where id in (${A.id}, ${B.id})`;
  const [{ n }] = await sql`select count(*)::int n from users where id like ${`${run}%`}`;
  check("temporary users removed", n === 0);
}
console.log(failed ? `\n${failed} failed` : "\nAll passed");
process.exit(failed ? 1 : 0);
