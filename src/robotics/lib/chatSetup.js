import { buildIndex } from "../../lib/retrieval";
import { buildRoboticsCorpus } from "../data/roboticsChat.js";
import { createRoboticsBrain } from "./roboticsBrain.js";

/**
 * Brain factory for the robotics ChatBot. Robotics knowledge only: it does not
 * load the software portfolio's corpus. Module-level so the ChatBot's memoised
 * brain is created once.
 */
export function createRoboticsChatBrain() {
  return createRoboticsBrain({ index: buildIndex(buildRoboticsCorpus()) });
}

export const ROBOTICS_CHAT_HISTORY_KEY = "gd_chat_history_robotics_v1";

export const ROBOTICS_CHAT_INTRO =
  "Hi — I'm Gaurav's on-site AI persona, in robotics mode. Ask about RoboMotion, FusionTrack3D, the algorithms behind them, or how the projects were tested. Answers come only from the verified project documentation on this site.";
