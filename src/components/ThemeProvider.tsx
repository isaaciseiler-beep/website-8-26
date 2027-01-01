import { flushSync } from "react-dom";
import { motionReduced } from "@/hooks/useMotionPreference";
import { fadeTheme } from "@/lib/themeFade";
import { createContext, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from "react";

export type Theme = "dark" | "light" | "system";
type ResolvedTheme = "dark" | "light";
// The old "theme" key was written on every visit, so it never told a choice from the default.
const STORAGE_KEY = "appearance";

interface ThemeContextType {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  setTheme: (t: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "dark",
  resolvedTheme: "dark",
  setTheme: () => {},
});

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  // Dark unless the visitor picked light. The script in index.html reads the same key before first paint.
  const [theme, setTheme] = useState<Theme>(() => window.localStorage.getItem(STORAGE_KEY) === "light" ? "light" : "dark");
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() =>
    window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
  );
  const resolvedTheme: ResolvedTheme = theme === "system" ? systemTheme : theme;

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const updateSystemTheme = () => setSystemTheme(media.matches ? "dark" : "light");

    updateSystemTheme();
    media.addEventListener("change", updateSystemTheme);
    return () => media.removeEventListener("change", updateSystemTheme);
  }, []);

  const applyTheme = (next: Theme) => {
    window.localStorage.setItem(STORAGE_KEY, next);

    const commit = () => flushSync(() => setTheme(next));
    if (motionReduced()) commit();
    else fadeTheme(commit);
  };

  useLayoutEffect(() => {
    const root = document.documentElement;

    root.classList.toggle("dark", resolvedTheme === "dark");
    root.classList.toggle("light", resolvedTheme === "light");
    root.dataset.themePreference = theme;
    root.style.colorScheme = resolvedTheme;
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute(
      "content",
      resolvedTheme === "dark" ? "#000000" : "#ffffff",
    );
  }, [theme, resolvedTheme]);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme: applyTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
