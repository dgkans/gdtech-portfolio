import { createContext, useContext } from "react";

/** Recruiter / Engineer reading mode context (provider in components/viewMode.jsx). */
export const ViewModeContext = createContext({ mode: "recruiter", setMode: () => {} });

export function useViewMode() {
  return useContext(ViewModeContext);
}
