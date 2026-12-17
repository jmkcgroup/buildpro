// Dark/light mode logic. The choice is saved in the browser (localStorage).
export type Theme = "light" | "dark";

const STORAGE_KEY = "theme";

export function getTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function setTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  localStorage.setItem(STORAGE_KEY, theme);
}

// To listen for dark mode on/off (client components, e.g. map tiles)
export function subscribeTheme(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

// Runs before the page loads, so the wrong theme does not flash.
export const themeInitScript = `
(function () {
  try {
    if (localStorage.getItem("demo-version") !== "3-sites") {
      var theme = localStorage.getItem("${STORAGE_KEY}");
      localStorage.clear();
      if (theme) localStorage.setItem("${STORAGE_KEY}", theme);
      localStorage.setItem("demo-version", "3-sites");
    }
  } catch (e) {}
  try {
    var saved = localStorage.getItem("${STORAGE_KEY}");
    var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (saved === "dark" || (!saved && prefersDark)) {
      document.documentElement.classList.add("dark");
    }
  } catch (e) {}
})();
`;
