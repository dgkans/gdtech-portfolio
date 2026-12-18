import React from "react";
import ReactDOM from "react-dom/client";
import { ThemeProvider } from "../components/ThemeProvider.jsx";
import CaseStudyApp from "./CaseStudyApp.jsx";
import "./robotics.css";

const root = document.getElementById("root");

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <ThemeProvider>
      <CaseStudyApp slug={root.dataset.project} />
    </ThemeProvider>
  </React.StrictMode>
);
