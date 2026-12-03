"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export default function ThemeToggle() {
    const [mounted, setMounted] = useState(false);
    const { resolvedTheme, setTheme } = useTheme();

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;

    const isDark = resolvedTheme === "dark";

    // Spec icon button: 36px, surface, outline border that goes to ink on hover (2px radius).
    return (
        <button
            type="button"
            aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
            onClick={() => setTheme(isDark ? "light" : "dark")}
            className="
        flex h-9 w-9 shrink-0 items-center justify-center
        rounded-[var(--radius-press)] border border-[var(--outline)]
        bg-[var(--surface)] text-[var(--foreground)]
        transition-colors duration-[var(--duration-stamp)] hover:border-[var(--ink)]
      "
        >
            {isDark ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
        </button>
    );
}
