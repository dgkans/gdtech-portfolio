import React from "react";
import ReactDOM from "react-dom/client";
import { ThemeProvider } from "../components/ThemeProvider.jsx";
import RoboticsApp from "./RoboticsApp.jsx";
import "./robotics.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider>
      <RoboticsApp />
    </ThemeProvider>
  </React.StrictMode>
);
