import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface ThemeToggleProps {
  showLabel?: boolean;
  className?: string;
}

export function ThemeToggle({ showLabel = false, className = '' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const shouldReduceMotion = useReducedMotion();
  const isLight = theme === 'light';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
      aria-pressed={isLight}
      className={`theme-toggle-btn inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 text-white transition-all duration-300 hover:border-[#A020F0]/60 hover:bg-[#A020F0]/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A020F0] ${
        showLabel ? 'px-4 py-2.5 text-sm font-semibold' : 'h-10 w-10'
      } ${className}`}
    >
      <span className="relative flex h-4 w-4 items-center justify-center">
        <AnimatePresence mode="wait" initial={false}>
          {isLight ? (
            <motion.span
              key="moon"
              initial={shouldReduceMotion ? { opacity: 1 } : { rotate: -90, opacity: 0, scale: 0.6 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { rotate: 90, opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.22 }}
              className="flex items-center justify-center"
            >
              <Moon className="h-4 w-4 text-[#8A14F0]" aria-hidden="true" />
            </motion.span>
          ) : (
            <motion.span
              key="sun"
              initial={shouldReduceMotion ? { opacity: 1 } : { rotate: 90, opacity: 0, scale: 0.6 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { rotate: -90, opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.22 }}
              className="flex items-center justify-center"
            >
              <Sun className="h-4 w-4 text-[#E9D5FF]" aria-hidden="true" />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      {showLabel && <span>{isLight ? 'Dark Mode' : 'Light Mode'}</span>}
    </button>
  );
}
