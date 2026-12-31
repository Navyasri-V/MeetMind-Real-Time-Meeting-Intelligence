import test from "node:test";
import assert from "node:assert/strict";
import { analyze } from "../public/analyzer.js";

const line = (speaker, text) => ({ speaker, text, time: "10:00" });

test("finds actions with owner and due date", () => {
  const { actions } = analyze([line("Rahul", "I will fix it by Friday.")]);
  assert.equal(actions[0].owner, "Rahul");
  assert.match(actions[0].due, /Friday/);
});

test("separates decisions, questions and risks", () => {
  const a = analyze([
    line("A", "We decided to launch in January."),
    line("B", "Who is handling support?"),
    line("C", "The bug is a blocker.")
  ]);
  assert.equal(a.decisions.length, 1);
  assert.equal(a.questions.length, 1);
  assert.equal(a.risks.length, 1);
  assert.equal(a.actions.length, 0);
});

test("handles an empty meeting", () => {
  assert.equal(analyze([]).words, 0);
});
