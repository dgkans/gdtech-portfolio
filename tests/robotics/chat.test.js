import test from "node:test";
import assert from "node:assert/strict";
import { buildIndex } from "../../src/lib/retrieval.js";
import { buildRoboticsCorpus, roboticsAnswers, roboticsSeedQuestions } from "../../src/robotics/data/roboticsChat.js";
import { createRoboticsBrain, detectRoboticsIntent } from "../../src/robotics/lib/roboticsBrain.js";

const brain = createRoboticsBrain({ index: buildIndex(buildRoboticsCorpus()) });

test("every suggested robotics question is answered by a curated intent", () => {
  const expected = {
    "Tell me about RoboMotion": "robomotion",
    "How does your motion planner work?": "planner",
    "Explain your inverse kinematics implementation": "ik",
    "What is FusionTrack3D?": "fusion",
    "Which robotics algorithms have you implemented?": "algorithms",
    "Tell me about your C++ experience": "cpp",
    "Have you worked with physical robots or simulation?": "hardware",
  };
  for (const q of roboticsSeedQuestions) {
    assert.equal(detectRoboticsIntent(q), expected[q], q);
    const r = brain.answer(q);
    assert.ok(r.text.length > 80, `substantive answer for: ${q}`);
  }
});

test("hardware question is answered honestly as simulation-only", () => {
  const r = brain.answer("Have you worked with physical robots?");
  assert.match(r.text, /simulation/i);
  assert.match(r.text, /not physical hardware|never driven a real robot/i);
});

test("answers never claim ROS experience", () => {
  const r = brain.answer("Do you know ROS 2 and MoveIt?");
  assert.match(r.text, /Neither project uses ROS 2/);
});

test("unrelated questions get a robotics-only fallback, never software-portfolio content", () => {
  const r = brain.answer("What is your visa status and start date?");
  assert.match(r.text, /robotics projects/);
  assert.doesNotMatch(r.text, /MOFSL|Jaldoot|CHCS|software engineer/i);
});

test("contact questions are answered from the robotics page", () => {
  const r = brain.answer("How can I contact you?");
  assert.match(r.text, /contact form|Email/i);
});

test("robotics corpus contains no work-experience or software-portfolio content", () => {
  const all = buildRoboticsCorpus().map((c) => c.text).join(" ");
  assert.doesNotMatch(all, /MOFSL|Jaldoot|CHCS|Symbotic|Bosch|linkedin|r[eé]sum[eé]|professionally/i);
  const answers = Object.values(roboticsAnswers).map((f) => f().text).join(" ");
  assert.doesNotMatch(answers, /MOFSL|Jaldoot|CHCS|Symbotic|Bosch|linkedin|r[eé]sum[eé]|professionally/i);
});

test("tell me more follows up on the last robotics project", () => {
  brain.answer("What is FusionTrack3D?");
  const r = brain.answer("tell me more");
  assert.match(r.text, /More on \*\*FusionTrack3D\*\*/);
});

test("corpus is built from project data and links to robotics pages", () => {
  const corpus = buildRoboticsCorpus();
  assert.ok(corpus.length > 20);
  // Links stay on the robotics site: its home ("/#section") or a case study.
  assert.ok(corpus.every((c) => c.text && c.link && /^\/(#|projects\/)/.test(c.link)), JSON.stringify(corpus.map((c) => c.link)));
});
