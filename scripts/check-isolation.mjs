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
      export * from "./src/lib/todos";
      export * from "./src/lib/activity-reads";
      export * from "./src/lib/calendar-reads";
      export * from "./src/lib/progress-reads";
      export * from "./src/lib/session-reads";
      export * from "./src/lib/training-reads";
      export { localDate } from "./src/lib/day";`,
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
        b.onResolve({ filter: /^(server-only|next\/cache|@\/lib\/session)$/ }, (a) => ({ path: a.path, namespace: "stub" }));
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
  const parts = [];
  for (const t of ["exercises", "program_exercises", "workout_schedule", "workout_sessions", "todo_series", "todos", "events", "goals", "daily_activity"]) {
    parts.push(await sql.query(`select to_jsonb(t) j from ${t} t where user_id = $1 order by to_jsonb(t)::text`, [user.id]));
  }
  for (const t of ["session_exercises", "workout_sets"]) {
    parts.push(await sql.query(`select to_jsonb(t) j from ${t} t join workout_sessions s on s.id = t.session_id where s.user_id = $1 order by t.id`, [user.id]));
  }
  return JSON.stringify(parts);
}
const readAll = async (user) =>
  JSON.stringify([
    await app.getTodayTodos(user),
    await app.getActivity(user),
    await app.getCalendarRange(user, today, today),
    await app.getTrainingSetup(user),
    await app.getTrainingProgress(user),
    await app.getTaskProgress(user),
    await app.getActiveSessionSummary(user),
    await app.getTrainPageData(user, await app.getTrainingSetup(user)),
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

  // The second user sees nothing of it...
  as(B);
  const seen = await readAll(B);
  check("B: no page data contains A's rows", !seen.includes(A.id) && !/SECRET (task|done|series|event)/.test(seen) && !seen.includes("77.5"));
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
  await attack("log set in session", app.session.logSet({ sessionId: started.sessionId, exerciseId: exB, reps: 1, weightKg: 1, restSeconds: 1, toFailure: false }));
  const [{ id: setA }] = await sql`select w.id from workout_sets w join workout_sessions s on s.id = w.session_id where s.user_id = ${A.id}`;
  await attack("delete set", app.session.deleteSet(setA));
  await attack("add exercise to session", app.session.addSessionExercise(started.sessionId, exB));
  await attack("cancel session", app.session.cancelSession(started.sessionId));
  await attack("close session", app.session.closeSession(started.sessionId));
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
  check("A: finishes the workout", closed.ok && closed.setCount === 1, JSON.stringify(closed));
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
