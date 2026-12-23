import React, { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { Moon, Sun } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
  variant?: 'icon' | 'segmented';
}

const THEME_OPTIONS = [
  { id: 'light', label: 'Claro' },
  { id: 'dark', label: 'Oscuro' },
  { id: 'ocean', label: 'Océano' },
] as const;

/**
 * Selector de tema para Punto Lavandería (Claro, Oscuro y Océano).
 * Persistido automáticamente en localStorage.
 */
export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  className,
  showLabel = false,
  variant = 'icon',
}) => {
  const { theme, setTheme } = useTheme();
  const { t } = useLanguage();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentTheme = mounted ? theme || 'dark' : 'dark';

  if (variant === 'segmented') {
    return (
      <div
        role="group"
        aria-label="Color"
        className={cn(
          'grid grid-cols-3 gap-1 rounded-[10px] border border-border bg-card p-1',
          className
        )}
      >
        {THEME_OPTIONS.map((opt) => {
          const active = currentTheme === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTheme(opt.id)}
              aria-pressed={active}
              className={cn(
                'rounded-[7px] py-1.5 text-xs font-medium transition-colors',
                active
                  ? 'bg-primary font-bold text-primary-foreground'
                  : 'text-foreground/80 hover:bg-accent hover:text-accent-foreground'
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    );
  }

  const isDark = currentTheme === 'dark' || currentTheme === 'ocean';

  const cycleTheme = () => {
    const next =
      currentTheme === 'light' ? 'dark' : currentTheme === 'dark' ? 'ocean' : 'light';
    setTheme(next);
  };

  return (
    <button
      type="button"
      onClick={cycleTheme}
      aria-label="Cambiar tema (Claro / Oscuro / Océano)"
      title="Cambiar tema (Claro / Oscuro / Océano)"
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted',
        className
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-amber-400" />
      ) : (
        <Moon className="h-4 w-4 text-slate-700" />
      )}
      {showLabel && (
        <span>
          {currentTheme === 'ocean'
            ? 'Océano'
            : currentTheme === 'light'
              ? t('theme.light', 'Claro')
              : t('theme.dark', 'Oscuro')}
        </span>
      )}
    </button>
  );
};
