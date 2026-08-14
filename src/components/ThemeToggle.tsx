"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const KEY = "sf-theme";

export function ThemeToggle() {
  const [light, setLight] = useState(false);

  useEffect(() => {
    // Reading the initial theme from the DOM (set by the inline script).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLight(document.documentElement.classList.contains("light"));
  }, []);

  function toggle() {
    const next = !light;
    setLight(next);
    try {
      if (next) document.documentElement.classList.add("light");
      else document.documentElement.classList.remove("light");
      localStorage.setItem(KEY, next ? "light" : "dark");
    } catch {}
  }

  return (
    <button
      onClick={toggle}
      className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface)]/70 p-2 text-zinc-300 backdrop-blur transition-colors hover:border-zinc-600 hover:text-zinc-100"
      aria-label={light ? "Switch to dark mode" : "Switch to light mode"}
    >
      {light ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}