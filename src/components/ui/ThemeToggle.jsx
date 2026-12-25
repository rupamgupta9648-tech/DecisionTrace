import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export function ThemeToggle({ className = '', showLabel = false }) {
  const { resolved, toggleTheme } = useTheme();
  const isDark = resolved === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Dark mode' : 'Light mode'}
      aria-pressed={isDark}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`inline-flex items-center justify-center gap-2 rounded-lg border border-transparent p-2 text-ink-secondary transition-colors duration-150 hover:bg-surface-hover hover:text-ink ${className}`}
    >
      {isDark ? (
        <Sun className="h-4 w-4 shrink-0" strokeWidth={1.75} />
      ) : (
        <Moon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
      )}
      {showLabel && (
        <span className="text-sm font-medium">{isDark ? 'Light mode' : 'Dark mode'}</span>
      )}
    </button>
  );
}
