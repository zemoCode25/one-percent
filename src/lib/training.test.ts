import assert from "node:assert/strict";
import { test } from "node:test";
import { exerciseSlug, parseNewExercise, parseRestTimes, parseTarget } from "./training";

const valid = {
  name: "Hack Squat",
  group: "lower",
  section: null,
  sets: 3,
  reps: 10,
  kg: 60,
  stepKg: 5,
  restSeconds: 90,
};

test("a new exercise keeps its options and gets a slug", () => {
  assert.deepEqual(parseNewExercise(valid), { ...valid, slug: "hack-squat" });
  assert.equal(parseNewExercise({ ...valid, name: "  Hack   Squat " })?.name, "Hack Squat");
  assert.equal(parseNewExercise({ ...valid, kg: null })?.kg, null);
});

test("names that only differ in case, spaces or dashes share a slug", () => {
  assert.equal(exerciseSlug("Leg  Press"), exerciseSlug("leg-press"));
  assert.equal(exerciseSlug("Développé"), "développé");
  assert.equal(exerciseSlug(" -- "), "");
});

test("upper needs Push or Pull, lower has neither", () => {
  assert.ok(parseNewExercise({ ...valid, group: "upper", section: "pull" }));
  assert.equal(parseNewExercise({ ...valid, group: "upper", section: null }), null);
  assert.equal(parseNewExercise({ ...valid, section: "push" }), null);
});

test("out-of-range options are refused", () => {
  for (const bad of [
    { name: "" },
    { name: "!!!" },
    { name: "x".repeat(41) },
    { name: 5 },
    { group: "core" },
    { sets: 0 },
    { sets: 11 },
    { reps: 51 },
    { reps: 1.5 },
    { kg: -1 },
    { kg: 501 },
    { kg: 1.234 },
    { kg: NaN },
    { stepKg: 3 },
    { restSeconds: 10 },
    { restSeconds: 601 },
  ]) {
    assert.equal(parseNewExercise({ ...valid, ...bad }), null, JSON.stringify(bad));
  }
  assert.equal(parseNewExercise(null), null);
});

test("two-decimal weights are accepted despite float rounding", () => {
  for (const kg of [1.1, 4.35, 20.41, 32.35]) {
    assert.ok(parseTarget({ id: 1, sets: 2, reps: 8, kg, stepKg: 2.5 }), String(kg));
  }
});

test("rest times can be saved for a library over 50 exercises", () => {
  const times = Array.from({ length: 60 }, (_, i) => ({ id: i + 1, seconds: 90 }));
  assert.equal(parseRestTimes(times)?.length, 60);
});
