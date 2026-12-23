import React, { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { Moon, Sun, Waves, Check } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
  variant?: 'icon' | 'segmented' | 'menu';
}

const THEME_OPTIONS = [
  { id: 'light', label: 'Claro', icon: Sun },
  { id: 'dark', label: 'Oscuro', icon: Moon },
  { id: 'ocean', label: 'Océano', icon: Waves },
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

  if (variant === 'menu') {
    const ActiveIcon =
      currentTheme === 'light' ? Sun : currentTheme === 'ocean' ? Waves : Moon;
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Cambiar tema"
            title="Cambiar tema (Claro / Oscuro / Océano)"
            className={cn(
              'inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-primary hover:bg-accent',
              className
            )}
          >
            <ActiveIcon
              className={cn(
                'h-4 w-4',
                currentTheme === 'light'
                  ? 'text-amber-500'
                  : currentTheme === 'ocean'
                    ? 'text-amber-300'
                    : 'text-primary'
              )}
            />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top" className="min-w-[140px]">
          {THEME_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = currentTheme === opt.id;
            return (
              <DropdownMenuItem
                key={opt.id}
                onClick={() => setTheme(opt.id)}
                className="flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Icon className="h-4 w-4" />
                  {opt.label}
                </span>
                {active && <Check className="h-3.5 w-3.5 text-primary" />}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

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
