export type Theme = "dark" | "light";
export const THEME_KEY = "lexforge-theme";

// Runs before first paint so a saved light theme never flashes dark.
export const themeScript = `try{if(localStorage.getItem("${THEME_KEY}")==="light")document.documentElement.classList.remove("dark")}catch(e){}`;

export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage unavailable: theme still applies for this session.
  }
}
