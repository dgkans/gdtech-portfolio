import { ChatBot } from "../../components/ChatBot";
import { RoboticsNav } from "./RoboticsNav.jsx";
import { ViewModeProvider } from "./viewMode.jsx";
import { roboticsSeedQuestions } from "../data/roboticsChat.js";
import {
  createRoboticsChatBrain,
  ROBOTICS_CHAT_HISTORY_KEY,
  ROBOTICS_CHAT_INTRO,
} from "../lib/chatSetup.js";

/** Shared frame for every robotics page: nav, main landmark and chatbot. */
export const RoboticsShell = ({ onHome = true, children }) => (
  <ViewModeProvider>
    <RoboticsNav onHome={onHome} />
    <main id="main" tabIndex={-1} className="outline-none">
      {children}
    </main>
    <ChatBot
      brainFactory={createRoboticsChatBrain}
      seeds={roboticsSeedQuestions}
      historyKey={ROBOTICS_CHAT_HISTORY_KEY}
      intro={ROBOTICS_CHAT_INTRO}
    />
  </ViewModeProvider>
);
