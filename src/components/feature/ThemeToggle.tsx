import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

interface ThemeToggleProps {
  className?: string;
}

export default function ThemeToggle({ className = "" }: ThemeToggleProps) {
  const { theme, toggle } = useTheme();

  return (
    <button
      onClick={toggle}
      className={`relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${className}`}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    >
      {theme === "dark" ? (
        <Sun className="w-4 h-4 text-white/50 hover:text-white transition-colors" />
      ) : (
        <Moon className="w-4 h-4 text-wk-meta-grey hover:text-wk-ink transition-colors" />
      )}
    </button>
  );
}