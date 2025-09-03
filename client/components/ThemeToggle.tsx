import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const pref = localStorage.getItem("theme");
    const initial = pref ? pref === "dark" : root.classList.contains("dark");
    setDark(initial);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [dark]);

  return (
    <button
      aria-label="Toggle theme"
      onClick={() => setDark((v) => !v)}
      className="relative inline-flex h-9 w-16 items-center rounded-full bg-muted/50 backdrop-blur-md border border-white/10 shadow-inner transition-colors hover:bg-muted/70"
    >
      <span
        className={`inline-block h-7 w-7 transform rounded-full bg-gradient-to-br from-primary to-purple-500 shadow-lg transition-transform ${dark ? "translate-x-8" : "translate-x-1"}`}
      />
    </button>
  );
}
