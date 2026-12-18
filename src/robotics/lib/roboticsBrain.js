import { roboticsAnswers, roboticsFollowUps } from "../data/roboticsChat.js";

/**
 * Robotics-aware answer engine for the shared ChatBot UI.
 *
 * Routing order:
 *   1. curated robotics intents (answers built from verified project data);
 *   2. TF-IDF retrieval over the robotics corpus when it matches well;
 *   3. otherwise a short robotics-only fallback. This brain is deliberately
 *      self-contained: it never answers from the software portfolio.
 *
 * Dependencies are injected so this module stays testable in Node.
 */

// Ordered: the first matching intent wins.
const INTENTS = [
  ["hardware", /\b(physical|hardware|real[- ]?(world )?robots?|real robot|deploy(ed|ment)?|sim(ulation|ulator)?s? (only|vs|or)|or simulation|on a robot)\b/],
  ["ros", /\b(ros ?2?|moveit|nav ?2|gazebo|isaac)\b/],
  ["cpp", /(c\+\+|\bcpp\b|\bcplusplus\b|\beigen\b|\bcmake\b)/],
  ["ik", /(inverse kinematics|\bik\b|damped least|\bdls\b|jacobian|kinematic)/],
  ["planner", /(motion plan|planner|path plan|\brrt|collision[- ]?(aware|check|free)|shortcut|trajectory)/],
  ["control", /(torque|\bpd\b|gravity comp|controller|control law|mujoco|dynamics)/],
  ["fusion", /(fusiontrack|fusion ?track|lidar|sensor fusion|nuscenes|perception|kalman|yolo|object tracking|3d tracking)/],
  ["algorithms", /(algorithm|what (have|did) (you|he) (implement|build)|which .*implement)/],
  ["results", /(result|benchmark|metric|success rate|how (well|good)|evaluat)/],
  ["playground", /(playground|browser demo|interactive demo|try it)/],
  ["robomotion", /(robomotion|robo motion|franka|panda|manipulat|robot arm|robotic arm)/],
];

const MORE = /^(tell me more|more|details?|go on|elaborate|continue|and\??|what else)\b/;
const RETRIEVAL_MIN_SCORE = 0.22;

export function detectRoboticsIntent(query) {
  const q = String(query || "").toLowerCase();
  for (const [id, re] of INTENTS) if (re.test(q)) return id;
  return null;
}

export function createRoboticsBrain({ index }) {
  let lastFollow = null;

  function answer(query) {
    const q = String(query || "").trim();
    const qLower = q.toLowerCase();

    if (lastFollow && MORE.test(qLower) && roboticsFollowUps[lastFollow]) {
      const r = roboticsFollowUps[lastFollow]();
      return { ...r, follow: lastFollow };
    }

    const intent = detectRoboticsIntent(qLower);
    if (intent) {
      const r = roboticsAnswers[intent]();
      lastFollow = r.follow || null;
      return { follow: lastFollow, ...r };
    }

    const hits = index.search(q, 3);
    const top = hits[0];
    if (top && top.score >= RETRIEVAL_MIN_SCORE) {
      lastFollow = null;
      const second = hits[1] && hits[1].score >= RETRIEVAL_MIN_SCORE ? hits[1] : null;
      return {
        text: second ? `${top.text}\n\nAlso relevant: ${second.text}` : top.text,
        sources: hits.filter((h) => h.score >= RETRIEVAL_MIN_SCORE).slice(0, 2),
        follow: null,
      };
    }

    lastFollow = null;
    return {
      text: "I can answer questions about Gaurav's robotics projects (RoboMotion, FusionTrack3D), the algorithms behind them, his robotics skills, education and how to contact him.",
      sources: [],
      follow: null,
    };
  }

  function reset() {
    lastFollow = null;
  }

  function contextForLLM(query, k = 6) {
    return index
      .search(query, k)
      .map((h) => `[${h.section}] ${h.title}: ${h.text}`)
      .join("\n\n");
  }

  return { answer, reset, contextForLLM };
}
