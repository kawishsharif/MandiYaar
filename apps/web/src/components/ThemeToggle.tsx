"use client";
import { useState } from "react";
// Follows the phone setting by default; a manual choice is remembered (guide 3.1).
export function ThemeToggle({ label }: { label: string }) {
  const [, force] = useState(0);
  const toggle = () => {
    const root = document.documentElement;
    const cur = root.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const next = cur === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch {}
    force((n) => n + 1);
  };
  return (
    <button type="button" className="icon-btn" aria-label={label} onClick={toggle}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
    </button>
  );
}
