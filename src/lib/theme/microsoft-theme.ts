import { type CSSProperties } from "react";

export const microsoftThemeVars = {
  light: {
    "--ms-blue": "#0078d4",
    "--ms-blue-hover": "#106ebe",
    "--ms-blue-light": "#deecf9",
    "--sidebar-width": "16rem",
  } satisfies Record<string, string>,
  dark: {
    "--ms-blue": "#479ef5",
    "--ms-blue-hover": "#62abf5",
    "--ms-blue-light": "#0f2d4a",
    "--sidebar-width": "16rem",
  } satisfies Record<string, string>,
} as const;

export function getMicrosoftThemeStyle(isDark: boolean): CSSProperties {
  return microsoftThemeVars[isDark ? "dark" : "light"] as CSSProperties;
}
